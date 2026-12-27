import {
  convertCertBufferToPEM,
  decodeAttestationObject,
  decodeCredentialPublicKey,
  isoBase64URL,
  isoCBOR,
  isoUint8Array,
  toHash,
  validateCertificatePath,
  verifySignature,
} from "@simplewebauthn/server/helpers";
import { v } from "convex/values";

import { internal } from "./_generated/api";
import { internalMutation, internalQuery, type ActionCtx } from "./_generated/server";
import { APPLE_APP_ATTEST_ROOT } from "./appAttestRoot";
import { env } from "./env";

type Bytes = Uint8Array<ArrayBuffer>;

const PROTECTED_PATHS = /^\/api\/auth\/(sign-in|sign-up|email-otp)\//;
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const AAGUIDS = {
  production: ["appattest"],
  development: ["appattestdevelop", "appattestsandbox"],
};
const NONCE_EXTENSION = "06092a864886f76364080204263024a1220420";
const COSE_X = -2;
const COSE_Y = -3;

const toHex = isoUint8Array.toHex;
const fromBase64 = (text: string): Bytes => isoBase64URL.toBuffer(text, "base64");
const sha256 = async (data: Bytes | string): Promise<Bytes> => await toHash(data);
const isEqual = (a: Uint8Array, b: Uint8Array) => toHex(a as Bytes) === toHex(b as Bytes);

function assert(condition: unknown, problem: string): asserts condition {
  if (!condition) throw new Error(`App Attest: ${problem}`);
}

function readAuthData(authData: Bytes) {
  const view = new DataView(authData.buffer, authData.byteOffset, authData.byteLength);
  return { appHash: authData.slice(0, 32), counter: view.getUint32(33) };
}

export async function verifyAttestation(input: {
  attestation: string;
  clientDataHash: Bytes;
  keyId: string;
  appId: string;
  environment: "development" | "production";
}): Promise<Bytes> {
  const decoded = decodeAttestationObject(fromBase64(input.attestation));
  assert((decoded.get("fmt") as string) === "apple-appattest", "wrong format");
  const certificates = decoded.get("attStmt").get("x5c") ?? [];
  assert(certificates.length === 2, "wrong certificates");
  const chain = certificates.map((certificate) => convertCertBufferToPEM(certificate));
  await validateCertificatePath(chain, [APPLE_APP_ATTEST_ROOT]);

  const authData = decoded.get("authData");
  const nonce = await sha256(isoUint8Array.concat([authData, input.clientDataHash]));
  assert(toHex(certificates[0]!).includes(NONCE_EXTENSION + toHex(nonce)), "wrong challenge");

  const { appHash, counter } = readAuthData(authData);
  assert(isEqual(appHash, await sha256(input.appId)), "wrong app");
  assert(counter === 0, "key was already used");
  const environment = isoUint8Array.toUTF8String(authData.slice(37, 53)).replace(/\0+$/, "");
  assert(AAGUIDS[input.environment].includes(environment), "wrong environment");

  const keyId = fromBase64(input.keyId);
  assert(keyId.length === 32 && isEqual(authData.slice(55, 87), keyId), "wrong key");
  const publicKey = authData.slice(87);
  const cose = decodeCredentialPublicKey(publicKey) as unknown as Map<number, Bytes>;
  const point = isoUint8Array.concat([new Uint8Array([4]), cose.get(COSE_X)!, cose.get(COSE_Y)!]);
  assert(isEqual(await sha256(point), keyId), "wrong public key");
  return publicKey;
}

export async function verifyAssertion(input: {
  assertion: string;
  message: string;
  publicKey: ArrayBuffer;
  appId: string;
}): Promise<number> {
  const decoded = isoCBOR.decodeFirst<Map<string, Bytes>>(fromBase64(input.assertion));
  const authData = decoded.get("authenticatorData")!;
  const { appHash, counter } = readAuthData(authData);
  assert(isEqual(appHash, await sha256(input.appId)), "wrong app");
  const isSigned = await verifySignature({
    signature: decoded.get("signature")!,
    data: await sha256(isoUint8Array.concat([authData, await sha256(input.message)])),
    credentialPublicKey: new Uint8Array(input.publicKey),
  });
  assert(isSigned, "wrong signature");
  return counter;
}

async function seal(text: string): Promise<string> {
  const key = new TextEncoder().encode(`app-attest:${env.authSecret}`);
  const algorithm = { name: "HMAC", hash: "SHA-256" };
  const secret = await crypto.subtle.importKey("raw", key, algorithm, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", secret, new TextEncoder().encode(text));
  return `${text}.${toHex(new Uint8Array(mac))}`;
}

const newChallenge = () => seal(`${Date.now() + CHALLENGE_TTL_MS}.${crypto.randomUUID()}`);

async function isOurChallenge(challenge: string): Promise<boolean> {
  const text = challenge.slice(0, challenge.lastIndexOf("."));
  return Number(text.split(".")[0]) > Date.now() && (await seal(text)) === challenge;
}

export const getKey = internalQuery({
  args: { keyId: v.string() },
  returns: v.union(v.null(), v.bytes()),
  handler: async (ctx, { keyId }) => {
    const key = await ctx.db
      .query("appAttestKeys")
      .withIndex("by_keyId", (q) => q.eq("keyId", keyId))
      .unique();
    return key?.publicKey ?? null;
  },
});

export const saveKey = internalMutation({
  args: { keyId: v.string(), publicKey: v.bytes() },
  returns: v.null(),
  handler: async (ctx, { keyId, publicKey }) => {
    const saved = await ctx.db
      .query("appAttestKeys")
      .withIndex("by_keyId", (q) => q.eq("keyId", keyId))
      .unique();
    if (!saved) await ctx.db.insert("appAttestKeys", { keyId, publicKey, counter: 0 });
    return null;
  },
});

export const advanceCounter = internalMutation({
  args: { keyId: v.string(), counter: v.number() },
  returns: v.boolean(),
  handler: async (ctx, { keyId, counter }) => {
    const key = await ctx.db
      .query("appAttestKeys")
      .withIndex("by_keyId", (q) => q.eq("keyId", keyId))
      .unique();
    if (!key || counter <= key.counter) return false;
    await ctx.db.patch("appAttestKeys", key._id, { counter });
    return true;
  },
});

export async function registerKey(ctx: ActionCtx, req: Request): Promise<Response> {
  if (!env.appAttest) return new Response(null, { status: 404 });
  try {
    const { keyId, challenge, attestation } = (await req.json()) as Record<string, string>;
    assert(keyId && challenge && attestation, "missing fields");
    assert(await isOurChallenge(challenge), "expired challenge");
    const { appId, environment } = env.appAttest;
    const clientDataHash = await sha256(challenge);
    const publicKey = await verifyAttestation({
      keyId,
      clientDataHash,
      attestation,
      appId,
      environment,
    });
    await ctx.runMutation(internal.appAttest.saveKey, { keyId, publicKey: publicKey.buffer });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.warn(error instanceof Error ? error.message : error);
    return new Response(null, { status: 400 });
  }
}

async function isAttested(ctx: ActionCtx, req: Request, path: string): Promise<boolean> {
  const keyId = req.headers.get("x-app-attest-key");
  const challenge = req.headers.get("x-app-attest-challenge");
  const assertion = req.headers.get("x-app-attest-assertion");
  if (!env.appAttest || !keyId || !challenge || !assertion) return false;
  if (!(await isOurChallenge(challenge))) return false;
  const publicKey = await ctx.runQuery(internal.appAttest.getKey, { keyId });
  if (!publicKey) return false;
  try {
    const message = [challenge, path, toHex(await sha256(await req.clone().text()))].join("\n");
    const { appId } = env.appAttest;
    const counter = await verifyAssertion({ assertion, message, publicKey, appId });
    return await ctx.runMutation(internal.appAttest.advanceCounter, { keyId, counter });
  } catch (error) {
    console.warn(error instanceof Error ? error.message : error);
    return false;
  }
}

export async function refuseUnattested(ctx: ActionCtx, req: Request): Promise<Response | null> {
  const path = new URL(req.url).pathname;
  if (!env.appAttest || !PROTECTED_PATHS.test(path)) return null;
  if (await isAttested(ctx, req, path)) return null;
  return new Response(
    JSON.stringify({
      code: "APP_ATTEST_REQUIRED",
      message: "We couldn't confirm this is a genuine copy of the app. Update it and try again.",
    }),
    {
      status: 403,
      headers: {
        "Content-Type": "application/json",
        "x-app-attest-challenge": await newChallenge(),
      },
    },
  );
}

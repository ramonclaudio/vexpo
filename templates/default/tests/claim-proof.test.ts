import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";
import { expect, test } from "vitest";

import { claimProof, settleUnprovenPassword } from "@/convex/claimProof";
import type { ClaimProof } from "@/convex/claimProof";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/convex/constants";

const EMAIL = "owner@example.com";
const CREATOR_PASSWORD = "creator-password-1";
const OWNER_PASSWORD = "owner-password-22";
const ORIGIN = "http://localhost:3000";

function makeAuth({ guarded }: { guarded: boolean }) {
  const db: Record<string, { providerId?: string }[]> = {
    user: [],
    session: [],
    account: [],
    verification: [],
  };
  const codes = new Map<string, string>();
  let proof: ClaimProof | undefined;
  const auth = betterAuth({
    baseURL: ORIGIN,
    secret: "nQ8vX2mK7pL4wZ9cR5tY1uB6hJ3fD0sA",
    database: memoryAdapter(db),
    rateLimit: { enabled: false },
    hooks: {
      before: createAuthMiddleware(async (hookCtx) => {
        proof = guarded ? claimProof(hookCtx) : undefined;
      }),
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      autoSignIn: false,
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      beforeEmailVerification: async (user) => {
        if (proof) await settleUnprovenPassword(proof, user);
      },
    },
    plugins: [
      emailOTP({
        overrideDefaultEmailVerification: true,
        disableSignUp: true,
        storeOTP: "hashed",
        sendVerificationOTP: async ({ email, otp }) => {
          codes.set(email, otp);
        },
      }),
    ],
  });
  const post = async (path: string, body: Record<string, unknown>) => {
    const response = await auth.handler(
      new Request(`${ORIGIN}/api/auth${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN },
        body: JSON.stringify(body),
      }),
    );
    return response.status;
  };
  const credentials = () => db.account!.filter((a) => a.providerId === "credential").length;
  return { post, codes, credentials };
}

async function claimedByCreator(guarded: boolean) {
  const app = makeAuth({ guarded });
  await app.post("/sign-up/email", { email: EMAIL, password: CREATOR_PASSWORD, name: "Creator" });
  await app.post("/email-otp/send-verification-otp", { email: EMAIL, type: "email-verification" });
  const signIn = (password: string) => app.post("/sign-in/email", { email: EMAIL, password });
  const verify = (extra: Record<string, unknown> = {}) =>
    app.post("/email-otp/verify-email", { email: EMAIL, otp: app.codes.get(EMAIL), ...extra });
  return { ...app, signIn, verify };
}

test("without the guard, the creator's password survives the owner's verification", async () => {
  const app = await claimedByCreator(false);
  expect(await app.verify()).toBe(200);
  expect(await app.signIn(CREATOR_PASSWORD)).toBe(200);
});

test("verifying with no password removes the creator's password", async () => {
  const app = await claimedByCreator(true);
  expect(await app.verify()).toBe(200);
  expect(app.credentials()).toBe(0);
  expect(await app.signIn(CREATOR_PASSWORD)).toBe(401);
});

test("verifying with a different password replaces the creator's", async () => {
  const app = await claimedByCreator(true);
  expect(await app.verify({ password: OWNER_PASSWORD })).toBe(200);
  expect(await app.signIn(CREATOR_PASSWORD)).toBe(401);
  expect(await app.signIn(OWNER_PASSWORD)).toBe(200);
});

test("verifying with the account's own password keeps it", async () => {
  const app = await claimedByCreator(true);
  expect(await app.verify({ password: CREATOR_PASSWORD })).toBe(200);
  expect(await app.signIn(CREATOR_PASSWORD)).toBe(200);
});

test("a wrong code changes nothing", async () => {
  const app = await claimedByCreator(true);
  expect(await app.post("/email-otp/verify-email", { email: EMAIL, otp: "000000", password: OWNER_PASSWORD })).toBe(400);
  expect(app.credentials()).toBe(1);
  expect(await app.verify({ password: CREATOR_PASSWORD })).toBe(200);
  expect(await app.signIn(CREATOR_PASSWORD)).toBe(200);
});

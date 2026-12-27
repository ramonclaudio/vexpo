import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { verifyAttestation } from "@/convex/appAttest";
import { attestedFetch } from "@/lib/app-attest";
import sample from "./apple-attestation.json";
import { appAttestDevice } from "./appAttestDevice";
import { SITE, backend } from "./backend";

type Device = Awaited<ReturnType<typeof appAttestDevice>>;
const phone = vi.hoisted(() => ({
  device: null as unknown as Device,
  root: "",
  supported: true,
  saved: null as string | null,
}));

vi.mock("@/convex/appAttestRoot", async (original) => {
  const { APPLE_APP_ATTEST_ROOT } = await original<typeof import("@/convex/appAttestRoot")>();
  return {
    get APPLE_APP_ATTEST_ROOT() {
      return phone.root || APPLE_APP_ATTEST_ROOT;
    },
  };
});
vi.mock("@/lib/env", () => ({ env: { convexSiteUrl: "https://example.convex.site" } }));
vi.mock("@expo/app-integrity", () => ({
  get isSupported() {
    return phone.supported;
  },
  generateKeyAsync: () => phone.device.generateKeyAsync(),
  attestKeyAsync: (key: string, text: string) => phone.device.attestKeyAsync(key, text),
  generateAssertionAsync: (key: string, text: string) =>
    phone.device.generateAssertionAsync(key, text),
}));
vi.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  getItemAsync: async () => phone.saved,
  setItemAsync: async (_: string, value: string) => void (phone.saved = value),
}));
vi.mock("expo-crypto", async () => {
  const { createHash } = await import("node:crypto");
  return {
    CryptoDigestAlgorithm: { SHA256: "sha256" },
    digestStringAsync: async (name: string, text: string) =>
      createHash(name).update(text).digest("hex"),
  };
});

beforeEach(() => void vi.useFakeTimers({ now: Date.UTC(2026, 3, 21) }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  Object.assign(phone, { root: "", supported: true, saved: null });
});

const apple = {
  keyId: sample.keyId,
  attestation: sample.attestation,
  clientDataHash: new TextEncoder().encode("example_server_challenge"),
  appId: "1234567890.com.example.myapp",
  environment: "production" as const,
};

test("App Attest: Apple's published sample passes, and any wrong detail fails", async () => {
  expect((await verifyAttestation(apple)).length).toBeGreaterThan(64);
  const wrong = {
    challenge: { clientDataHash: new TextEncoder().encode("another_challenge") },
    app: { appId: "1234567890.com.example.other" },
    environment: { environment: "development" as const },
    key: { keyId: btoa("x".repeat(32)) },
  };
  for (const [name, change] of Object.entries(wrong))
    await expect(verifyAttestation({ ...apple, ...change }), name).rejects.toThrow(`wrong ${name}`);
  vi.setSystemTime(Date.UTC(2026, 3, 30));
  await expect(verifyAttestation(apple)).rejects.toThrow("validity period");
});

test("App Attest: only signed requests from a genuine install reach sign-in", async () => {
  vi.stubGlobal("__DEV__", false);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv("APPLE_TEAM_ID", "ABCDE12345");
  vi.stubEnv("APP_BUNDLE_ID", "com.example.app");
  vi.stubEnv("APP_ATTEST", "production");
  phone.device = await appAttestDevice("ABCDE12345.com.example.app");
  phone.root = phone.device.root;

  const t = backend();
  const sent: [string, RequestInit | undefined][] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
    sent.push([String(url), init]);
    return await t.fetch(new URL(String(url)).pathname, init);
  });
  const guest = (send: typeof attestedFetch) =>
    send(`${SITE}/api/auth/sign-in/anonymous`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: SITE },
      body: "{}",
    });

  expect((await guest(fetch)).status, "unsigned").toBe(403);
  phone.supported = false;
  expect((await guest(attestedFetch)).status, "unsupported device").toBe(403);
  phone.supported = true;
  expect((await guest(attestedFetch)).status, "first request makes a key").toBe(200);
  const key = phone.saved;
  expect((await guest(attestedFetch)).status, "next request reuses it").toBe(200);
  expect(phone.saved).toBe(key);

  const [url, signed] = sent.at(-1)!;
  expect((await fetch(url, signed)).status, "replayed").toBe(403);
  const body = '{"changed":true}';
  const other = await phone.device.generateAssertionAsync(key!, "something else");
  const headers = new Headers(signed!.headers);
  headers.set("x-app-attest-assertion", other);
  expect((await fetch(url, { ...signed, headers, body })).status, "wrong signature").toBe(403);

  phone.device.forgetKeys();
  expect((await guest(attestedFetch)).status, "reinstalled app makes a new key").toBe(200);
  expect(phone.saved).not.toBe(key);

  phone.root = "";
  phone.saved = null;
  expect((await guest(attestedFetch)).status, "not signed by Apple").toBe(403);
});

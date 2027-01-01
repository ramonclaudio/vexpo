import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { api, components, internal } from "@/convex/_generated/api";
import type { Backend } from "./backend";

vi.stubEnv("PUSH_NOTIFICATIONS", "true");
const { SITE, backend } = await import("./backend");

const PASSWORD = "long-enough-1";
const PHONE = "Example/1 CFNetwork/3860 Darwin/27.3.0";
const ANDROID = "okhttp/5.3.2";
const EMAIL = "push@example.com";
const TOKEN = "ExponentPushToken[old-phone]";

type Message = { to: string; title: string; body: string; data: unknown; channelId: string };
let sent: Message[] = [];
let code = "";

beforeEach(() => {
  sent = [];
  vi.useFakeTimers({ now: 1_800_000_000_000 });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation((line: string) => {
    code = /^\[otp\] \S+ for \S+: (\d{6})/.exec(line)?.[1] ?? code;
  });
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const { host } = new URL(input instanceof Request ? input.url : input);
    if (host === "api.pwnedpasswords.com") return new Response("");
    if (host !== "exp.host") throw new Error(`unexpected request to ${host}`);
    const messages = JSON.parse(init!.body as string) as Message[];
    sent.push(...messages);
    return Response.json({ data: messages.map((_, i) => ({ status: "ok", id: `${i}` })) });
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const settle = (t: Backend) => t.finishAllScheduledFunctions(vi.runAllTimers);

let ip = 0;
const post = (t: Backend, path: string, body: unknown, userAgent: string, cookie = "") =>
  t.fetch(`/api/auth${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: SITE,
      "user-agent": userAgent,
      "x-forwarded-for": `10.0.1.${++ip % 250}`,
      cookie,
    },
    body: JSON.stringify(body),
  });

const cookieFrom = (r: Response) =>
  r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");

type Session = { _id: string; userId: string; userAgent: string };
const sessions = (t: Backend) =>
  t.run(
    async (ctx) =>
      (
        await ctx.runQuery(components.betterAuth.adapter.findMany, {
          model: "session",
          paginationOpts: { numItems: 100, cursor: null },
        })
      ).page as Session[],
  );

const hasToken = (t: Backend, sessionId: string) =>
  t.run(
    async (ctx) =>
      (await ctx.runQuery(components.pushNotifications.public.getStatusForUser, { userId: sessionId }))
        .hasToken,
  );

async function phoneWithAlerts(t: Backend) {
  await post(t, "/sign-up/email", { email: EMAIL, password: PASSWORD, name: "P" }, PHONE);
  const r = await post(t, "/email-otp/verify-email", { email: EMAIL, otp: code, password: PASSWORD }, PHONE);
  expect(r.status).toBe(200);
  await settle(t);
  const [session] = await sessions(t);
  const phone = t.withIdentity({ subject: session!.userId, sessionId: session!._id });
  await phone.mutation(api.push.saveDevice, { token: TOKEN });
  expect(await hasToken(t, session!._id)).toBe(true);
  return { phone, sessionId: session!._id, cookie: cookieFrom(r) };
}

const signIn = (t: Backend) =>
  post(t, "/sign-in/email", { email: EMAIL, password: PASSWORD }, ANDROID);

test("sign-in alerts: your other phone hears about a new sign-in, the new one doesn't", async () => {
  const t = backend();
  await phoneWithAlerts(t);
  expect(sent).toEqual([]);
  expect((await signIn(t)).status).toBe(200);
  const added = (await sessions(t)).find((s) => s.userAgent === ANDROID)!;
  await t
    .withIdentity({ subject: added.userId, sessionId: added._id })
    .mutation(api.push.saveDevice, { token: "ExponentPushToken[new-phone]" });
  await settle(t);
  expect(sent).toEqual([
    expect.objectContaining({
      to: TOKEN,
      title: "New sign-in",
      body: expect.stringContaining("Android just signed in"),
      data: { url: "/sessions" },
      channelId: "account",
    }),
  ]);
});

test("sign-in alerts: turning on two-factor isn't a new sign-in, and the app hears it has to save the phone again", async () => {
  const t = backend();
  const { sessionId, cookie } = await phoneWithAlerts(t);
  await signIn(t);
  await settle(t);
  const other = (await sessions(t)).find((s) => s.userAgent === ANDROID)!;
  const android = t.withIdentity({ subject: other.userId, sessionId: other._id });
  await android.mutation(api.push.saveDevice, { token: "ExponentPushToken[new-phone]" });
  sent = [];

  vi.setSystemTime(Date.now() + 60_000);
  const enabled = await post(t, "/two-factor/enable", { password: PASSWORD }, PHONE, cookie);
  const { totpURI } = (await enabled.json()) as { totpURI: string };
  const key = new TextDecoder().decode(base32.decode(new URL(totpURI).searchParams.get("secret")!));
  const totp = await createOTP(key).totp();
  const verified = await post(t, "/two-factor/verify-totp", { code: totp }, PHONE, cookie);
  expect(verified.status).toBe(200);
  await settle(t);
  expect(sent).toEqual([]);

  const swapped = (await sessions(t)).find((s) => s.userAgent === PHONE)!;
  expect(swapped._id).not.toBe(sessionId);
  const phone = t.withIdentity({ subject: swapped.userId, sessionId: swapped._id });
  expect(await phone.query(api.push.hasDevice, {})).toBe(false);
});

test("sign-in alerts: turning them off, signing out or deleting the account forgets the phone", async () => {
  const ways: Record<string, (t: Backend, p: Awaited<ReturnType<typeof phoneWithAlerts>>) => Promise<unknown>> = {
    "turned off": (_, { phone }) => phone.mutation(api.push.removeDevice, {}),
    "signed out": (t, { cookie }) => post(t, "/sign-out", {}, PHONE, cookie),
    deleted: (t) => t.mutation(internal.admin.deleteAccount, { email: EMAIL.toUpperCase() }),
  };
  for (const [name, forget] of Object.entries(ways)) {
    const t = backend();
    const device = await phoneWithAlerts(t);
    await forget(t, device);
    await settle(t);
    expect(await hasToken(t, device.sessionId), name).toBe(false);
  }
});

test("deleting an account by email signs it out and starts the wait, and says so when there isn't one", async () => {
  const t = backend();
  await phoneWithAlerts(t);
  const { deletedAt } = await t.mutation(internal.admin.deleteAccount, { email: EMAIL });
  expect(await sessions(t)).toEqual([]);
  expect((await t.run((ctx) => ctx.db.query("users").first()))?.deletedAt).toBe(deletedAt);
  await expect(t.mutation(internal.admin.deleteAccount, { email: "no@example.com" })).rejects.toThrow(
    "There's no account with that email",
  );
});

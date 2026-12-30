import { createOTP } from "@better-auth/utils/otp";
import { base32 } from "@better-auth/utils/base32";
import type { FunctionArgs } from "convex/server";
import * as fc from "fast-check";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { components, internal, api } from "@/convex/_generated/api";
import { SESSION_MAX_AGE_MS, createAuth } from "@/convex/auth";
import {
  ACCOUNT_DELETION_GRACE_MS,
  UNVERIFIED_ACCOUNT_TTL_MS,
  UNVERIFIED_CLAIM_HOLD_MS,
} from "@/convex/constants";
import { SITE, backend, type Backend } from "./backend";
import { softwarePasskey } from "./passkey";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const auth = components.betterAuth.adapter;
const PASSWORD = "long-enough-1";
const codes = new Map<string, string>();
const BREACHED = "password12345";
const BREACHED_SHA1 = "AE9030C665364EB2651D450E8321AE62DD51A726";
let breachService: "up" | "down" = "up";

beforeEach(() => {
  vi.useFakeTimers({ now: 1_800_000_000_000 });
  vi.spyOn(console, "log").mockImplementation((line: string) => {
    const code = /^\[otp\] (\S+) for (\S+): (\d{6})/.exec(line);
    if (code) codes.set(`${code[1]} ${code[2]}`, code[3]!);
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  breachService = "up";
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const { host, pathname } = new URL(input instanceof Request ? input.url : input);
    if (host !== "api.pwnedpasswords.com") throw new Error(`unexpected request to ${host}`);
    if (breachService === "down") return new Response("", { status: 503 });
    const found = pathname === `/range/${BREACHED_SHA1.slice(0, 5)}`;
    return new Response(found ? `${BREACHED_SHA1.slice(5)}:42` : "");
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

type Row = Record<string, unknown> & { _id: string };
const rows = (t: Backend, model: FunctionArgs<typeof auth.findMany>["model"]) =>
  t.run(
    async (ctx) =>
      (
        await ctx.runQuery(auth.findMany, {
          model,
          paginationOpts: { numItems: 500, cursor: null },
        })
      ).page as Row[],
  );
const settle = (t: Backend) => t.finishAllScheduledFunctions(vi.runAllTimers);
const nightly = async (t: Backend) => {
  await t.mutation(internal.users.hardDeleteExpired, {});
  await t.mutation(internal.users.purgeAbandonedGuests, {});
  await t.mutation(internal.users.purgeUnverifiedAccounts, {});
  await settle(t);
};

type Kind = "guest" | "unverified" | "verified" | "apple";
type Account = {
  id: string;
  kind: Kind;
  email: string;
  born: number;
  session?: { id: string; until: number };
  deletedAt?: number;
  bio?: string;
};

async function create(t: Backend, kind: Kind, n: number): Promise<Account> {
  const now = Date.now();
  const email = `u${n}@example.com`;
  const id = await t.run(async (ctx) => {
    const make = async (model: string, data: object) =>
      (await ctx.runMutation(auth.create, {
        input: { model, data: { createdAt: now, updatedAt: now, ...data } } as never,
      })) as Row;
    const user = await make("user", {
      name: "N",
      email,
      emailVerified: kind === "verified" || kind === "apple",
      isAnonymous: kind === "guest",
    });
    if (kind !== "guest")
      await make("account", {
        userId: user._id,
        accountId: user._id,
        providerId: kind === "apple" ? "apple" : "credential",
        refreshToken: kind === "apple" ? "r" : null,
      });
    if (kind === "unverified")
      await make("verification", {
        identifier: `email-verification-otp-${email}`,
        value: "x",
        expiresAt: now + 5 * 60_000,
      });
    await ctx.db.insert("users", {
      authId: user._id,
      createdAt: now,
      updatedAt: now,
      guestSince: kind === "guest" ? now : undefined,
      awaitingVerification: kind === "unverified" ? true : undefined,
    });
    return user._id;
  });
  const account: Account = { id, kind, email, born: now };
  if (kind !== "unverified") await signIn(t, account);
  return account;
}
async function signIn(t: Backend, a: Account) {
  const now = Date.now();
  const until = now + SESSION_MAX_AGE_MS;
  const s = await t.run(
    async (ctx) =>
      (await ctx.runMutation(auth.create, {
        input: {
          model: "session",
          data: {
            userId: a.id,
            token: `${a.id}-${now}-${Math.random()}`,
            expiresAt: until,
            createdAt: now,
            updatedAt: now,
          },
        },
      })) as Row,
  );
  a.session = { id: s._id, until };
}
const as = (t: Backend, a: Account) =>
  t.withIdentity({ subject: a.id, sessionId: a.session?.id ?? "none" });
const live = (a: Account) => !!a.session && a.session.until > Date.now();

async function check(t: Backend, accounts: Account[]) {
  const { app, files } = await t.run(async (ctx) => ({
    app: await ctx.db.query("users").collect(),
    files: (await ctx.db.system.query("_storage").collect()).map((f) => f._id as string),
  }));
  const users = await rows(t, "user");
  expect(app.map((u) => u.authId).sort(), "app and auth users match").toEqual(
    users.map((u) => u._id).sort(),
  );
  expect(
    app.flatMap((u) => (u.avatar ? [u.avatar as string] : [])).sort(),
    "every stored photo has exactly one owner",
  ).toEqual(files.sort());
  const ids = new Set(users.map((u) => u._id));
  const emails = users.map((u) => u.email as string);
  for (const model of ["session", "account"] as const)
    for (const r of await rows(t, model))
      expect(ids.has(r.userId as string), `${model} rows have an owner`).toBe(true);
  for (const r of await rows(t, "verification"))
    expect(
      emails.some((e) => (r.identifier as string).includes(e)),
      "codes have an owner",
    ).toBe(true);
  expect(app.length, "nothing outlives its deadline").toBe(accounts.length);
  for (const a of accounts) {
    const u = app.find((x) => x.authId === a.id);
    expect(u !== undefined, `${a.kind} account exists`).toBe(true);
    expect(u!.deletedAt).toBe(a.deletedAt);
    expect(u!.bio).toBe(a.bio);
  }
}

const step = fc.oneof(
  {
    weight: 1,
    arbitrary: fc.record({
      op: fc.constant("create" as const),
      kind: fc.constantFrom<Kind>("guest", "unverified", "verified", "apple"),
    }),
  },
  {
    weight: 6,
    arbitrary: fc.record({
      op: fc.constantFrom(
        "photo" as const,
        "photo" as const,
        "nophoto" as const,
        "bio" as const,
        "bio" as const,
        "delete" as const,
        "restore" as const,
        "signin" as const,
        "signin" as const,
        "verify" as const,
        "claim" as const,
      ),
      who: fc.nat(3),
    }),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      op: fc.constant("merge" as const),
      who: fc.constant<number>(0),
      into: fc.integer({ min: 1, max: 3 }),
    }),
  },
  {
    weight: 3,
    arbitrary: fc.record({
      op: fc.constant("wait" as const),
      hours: fc.constantFrom(1, 12, 23, 25, 24 * 6),
    }),
  },
  { weight: 1, arbitrary: fc.record({ op: fc.constant("month" as const) }) },
);

type Step = typeof step extends fc.Arbitrary<infer T> ? T : never;

async function run(t: Backend, steps: Step[]) {
  let accounts: Account[] = [];
  let n = 0;
  const pass = async (hours: number) => {
    for (let h = hours; h > 0; h -= 24) {
      vi.setSystemTime(Date.now() + Math.min(h, 24) * HOUR);
      await nightly(t);
      const now = Date.now();
      accounts = accounts.filter((a) => {
        if (a.deletedAt !== undefined) return !(a.deletedAt < now - ACCOUNT_DELETION_GRACE_MS);
        if (a.kind === "guest") return live(a) || !(a.born < now - SESSION_MAX_AGE_MS);
        if (a.kind === "unverified") return live(a) || !(a.born < now - UNVERIFIED_ACCOUNT_TTL_MS);
        return true;
      });
      await check(t, accounts);
    }
  };
  for (const kind of ["guest", "verified", "apple", "unverified"] as const)
    accounts.push(await create(t, kind, n++));
  for (const s of steps) {
    if (s.op === "create") accounts.push(await create(t, s.kind, n++));
    else if (s.op === "wait") await pass(s.hours);
    else if (s.op === "month") await pass(24 * 31);
    else {
      const a = accounts[s.who % (accounts.length || 1)];
      if (!a) continue;
      const me = as(t, a);
      const may = live(a) && a.deletedAt === undefined;
      if (s.op === "photo") {
        const id = await t.run((ctx) => ctx.storage.store(new Blob([String(n++)])));
        const r = await me.mutation(internal.users.attachAvatar, { storageId: id });
        expect("error" in r, "only a live, kept account can set a photo").toBe(!may);
      }
      if (s.op === "nophoto")
        expect(
          await me.mutation(api.users.deleteAvatar, {}).then(
            () => true,
            () => false,
          ),
        ).toBe(may);
      if (s.op === "bio") {
        const bio = `bio ${n++}`;
        const ok = await me.mutation(api.users.updateProfile, { bio }).then(
          () => true,
          () => false,
        );
        expect(ok).toBe(may);
        if (ok) a.bio = bio;
      }
      if (s.op === "delete") {
        const at = await me.mutation(api.users.deleteAccount, {}).then(
          (r) => r.deletedAt,
          () => undefined,
        );
        expect(at !== undefined).toBe(live(a) && a.kind !== "guest");
        if (at !== undefined && a.deletedAt === undefined) {
          a.deletedAt = at;
          a.session!.until = 0;
        }
      }
      if (s.op === "restore") {
        const ok = await me.mutation(api.users.restoreAccount, {}).then(
          () => true,
          () => false,
        );
        expect(ok).toBe(live(a));
        if (ok) a.deletedAt = undefined;
      }
      if (s.op === "signin" && a.kind !== "unverified") await signIn(t, a);
      if (s.op === "verify" && a.kind === "unverified") {
        await t.run((ctx) =>
          ctx.runMutation(auth.updateOne, {
            input: {
              model: "user",
              where: [{ field: "_id", value: a.id }],
              update: { emailVerified: true },
            },
          } as never),
        );
        a.kind = "verified";
      }
      if (s.op === "claim") {
        const free =
          a.kind === "unverified" &&
          a.deletedAt === undefined &&
          !live(a) &&
          Date.now() - a.born >= UNVERIFIED_CLAIM_HOLD_MS;
        expect(
          await t.mutation(internal.users.releaseUnverifiedClaim, { email: a.email }),
          "a new sign-up only replaces an unproven account",
        ).toBe(free);
        if (free) accounts = accounts.filter((x) => x !== a);
      }
      if (s.op === "merge") {
        const into = accounts[s.into % accounts.length]!;
        if (a.kind !== "guest" || into === a || into.kind === "guest") continue;
        await t.mutation(internal.users.mergeGuestData, { guestAuthId: a.id, authId: into.id });
        await t.mutation(internal.auth.onDelete, { model: "user", doc: { _id: a.id } } as never);
        await t.run(async (ctx) => {
          for (const model of ["session", "account"] as const)
            await ctx.runMutation(auth.deleteMany, {
              input: { model, where: [{ field: "userId", value: a.id }] },
              paginationOpts: { numItems: 100, cursor: null },
            } as never);
          await ctx.runMutation(auth.deleteOne, {
            input: { model: "user", where: [{ field: "_id", value: a.id }] },
          } as never);
        });
        if (into.deletedAt === undefined && into.bio === undefined) into.bio = a.bio;
        accounts = accounts.filter((x) => x !== a);
      }
    }
    await check(t, accounts);
    vi.setSystemTime(Date.now() + 60_000);
  }
}

const did = (
  op: "photo" | "bio" | "delete" | "restore" | "signin" | "verify" | "claim",
  who: number,
) => ({ op, who });
const [GUEST, MEMBER, NEWCOMER] = [0, 1, 3];
const PAST_BUGS: Step[][] = [
  [did("bio", GUEST), did("delete", MEMBER), { op: "merge" as const, who: GUEST, into: MEMBER }],
  [{ op: "wait", hours: 1 }, did("verify", NEWCOMER), did("claim", NEWCOMER)],
  [did("bio", GUEST), did("bio", MEMBER), { op: "merge" as const, who: GUEST, into: MEMBER }],
  [
    did("delete", MEMBER),
    did("signin", MEMBER),
    did("bio", MEMBER),
    did("photo", MEMBER),
    did("restore", MEMBER),
    did("bio", MEMBER),
  ],
];

test("account lifecycle: any order of events leaves exactly the right accounts, photos and sessions", async () => {
  await fc.assert(
    fc.asyncProperty(fc.array(step, { minLength: 4, maxLength: 16 }), async (steps) => {
      vi.setSystemTime(1_800_000_000_000);
      await run(backend(), steps);
    }),
    { numRuns: Number(process.env.RUNS ?? 40), examples: PAST_BUGS.map((steps) => [steps]) },
  );
}, 120_000);

test("cleanup reaches every account, past one batch", async () => {
  const t = backend();
  for (let i = 0; i < 120; i++) await create(t, "guest", i);
  vi.setSystemTime(Date.now() + 8 * DAY);
  await nightly(t);
  await check(t, []);
}, 60_000);

test("a missed cleanup is caught up later", async () => {
  const t = backend();
  await create(t, "unverified", 1);
  await create(t, "verified", 2);
  vi.setSystemTime(Date.now() + 60 * DAY);
  await nightly(t);
  expect((await rows(t, "user")).map((u) => u.email)).toEqual(["u2@example.com"]);
});

test("cleanup keeps an unverified account that has Apple sign-in", async () => {
  const t = backend();
  const account = await create(t, "unverified", 1);
  const now = Date.now();
  await t.run((ctx) =>
    ctx.runMutation(auth.create, {
      input: {
        model: "account",
        data: {
          userId: account.id,
          accountId: "apple-1",
          providerId: "apple",
          createdAt: now,
          updatedAt: now,
        },
      },
    }),
  );
  vi.setSystemTime(now + 2 * DAY);
  await nightly(t);
  await check(t, [account]);
});

let ip = 0;
const post = (t: Backend, path: string, body: unknown, headers: Record<string, string> = {}) =>
  t.fetch(`/api/auth${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: SITE,
      "x-forwarded-for": `10.0.0.${++ip % 250}`,
      ...headers,
    },
    body: JSON.stringify(body),
  });

test("sign-in limits: each route allows exactly its own number of tries", async () => {
  const limits: Record<string, number> = {
    "/sign-in/email-otp": 3,
    "/sign-in/email": 5,
    "/sign-in/username": 5,
    "/sign-in/anonymous": 5,
    "/sign-up/email": 3,
    "/email-otp/request-password-reset": 3,
    "/email-otp/reset-password": 3,
    "/email-otp/send-verification-otp": 3,
    "/email-otp/request-email-change": 3,
    "/email-otp/change-email": 3,
  };
  for (const [path, max] of Object.entries(limits)) {
    const t = backend();
    let allowed = 0;
    for (let i = 0; i < max + 3; i++)
      if ((await post(t, path, {}, { "x-forwarded-for": "10.9.9.9" })).status !== 429) allowed++;
    expect(allowed, path).toBe(max);
    expect((await rows(t, "rateLimit")).length, `${path} is counted in the database`).toBe(1);
  }
}, 60_000);

async function signedIn(t: Backend, email: string) {
  await post(t, "/sign-up/email", {
    email,
    password: PASSWORD,
    name: "Real",
    username: email.split("@")[0],
  });
  const r = await post(t, "/email-otp/verify-email", {
    email,
    otp: codes.get(`email-verification ${email}`),
    password: PASSWORD,
  });
  expect(r.status).toBe(200);
  return r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}
test("breached passwords: sign-up and password changes reject them", async () => {
  const t = backend();
  const signUp = (password: string) =>
    post(t, "/sign-up/email", { email: "new@example.com", password, name: "New", username: "new_1" });
  expect(await (await signUp(BREACHED)).json()).toMatchObject({ code: "PASSWORD_COMPROMISED" });
  expect(await rows(t, "user")).toEqual([]);

  const cookie = await signedIn(t, "new@example.com");
  const change = (newPassword: string) =>
    post(t, "/change-password", { currentPassword: PASSWORD, newPassword }, { cookie });
  const before = await rows(t, "account");
  expect(await (await change(BREACHED)).json()).toMatchObject({ code: "PASSWORD_COMPROMISED" });
  expect(await rows(t, "account")).toEqual(before);

  breachService = "down";
  expect((await change("another-pass-2")).status).toBe(500);
  expect(await rows(t, "account")).toEqual(before);
  breachService = "up";
  expect((await change("another-pass-2")).status).toBe(200);
});

const cookiesAfter = (r: Response, before = "") => {
  const cookies = new Map(before.split("; ").map((c) => [c.split("=")[0], c]));
  for (const c of r.headers.getSetCookie()) cookies.set(c.split("=")[0], c.split(";")[0]!);
  return [...cookies.values()].filter((c) => c && !c.endsWith("=")).join("; ");
};

async function withTwoFactor(t: Backend, email: string) {
  let cookie = await signedIn(t, email);
  const enabled = await post(t, "/two-factor/enable", { password: PASSWORD }, { cookie });
  const { totpURI, backupCodes } = (await enabled.json()) as { totpURI: string; backupCodes: string[] };
  const key = new URL(totpURI).searchParams.get("secret")!;
  const code = () => createOTP(new TextDecoder().decode(base32.decode(key))).totp();
  const verified = await post(t, "/two-factor/verify-totp", { code: await code() }, { cookie });
  expect(verified.status).toBe(200);
  cookie = cookiesAfter(verified, cookie);
  return { cookie, code, backupCodes };
}

test("two-factor: a password alone doesn't sign in, a code or an unused backup code does", async () => {
  const t = backend();
  const { code, backupCodes } = await withTwoFactor(t, "two@example.com");
  const challenge = async () => {
    const r = await post(t, "/sign-in/email", { email: "two@example.com", password: PASSWORD });
    expect(await r.json()).toMatchObject({ twoFactorRedirect: true });
    return cookiesAfter(r);
  };
  const sessions = (await rows(t, "session")).length;
  const cookie = await challenge();
  expect(cookie).not.toContain("session_token");
  expect((await post(t, "/two-factor/verify-totp", { code: "000000" }, { cookie })).status).toBe(401);
  expect((await rows(t, "session")).length).toBe(sessions);
  expect((await post(t, "/two-factor/verify-totp", { code: await code() }, { cookie })).status).toBe(200);

  const backup = { code: backupCodes[0] };
  const use = async () =>
    (await post(t, "/two-factor/verify-backup-code", backup, { cookie: await challenge() })).status;
  expect(await use()).toBe(200);
  expect(await use()).toBe(401);
});

test("two-factor: a guest stays a guest until the code is right, then their profile comes along", async () => {
  const t = backend();
  const { code } = await withTwoFactor(t, "two@example.com");
  const guest = await post(t, "/sign-in/anonymous", {});
  let cookie = cookiesAfter(guest);
  await t.run(async (ctx) => {
    const row = (await ctx.db.query("users").collect()).find((u) => u.guestSince !== undefined)!;
    await ctx.db.patch("users", row._id, { bio: "written as a guest" });
  });
  const who = async () => {
    const r = await t.fetch("/api/auth/get-session", { headers: { cookie, origin: SITE } });
    return ((await r.json()) as { user: { email: string; isAnonymous: boolean } } | null)?.user;
  };
  const challenge = await post(
    t,
    "/sign-in/email",
    { email: "two@example.com", password: PASSWORD },
    { cookie },
  );
  cookie = cookiesAfter(challenge, cookie);
  expect(await who()).toMatchObject({ isAnonymous: true });
  const wrong = await post(t, "/two-factor/verify-totp", { code: "000000" }, { cookie });
  cookie = cookiesAfter(wrong, cookie);
  expect(await who()).toMatchObject({ isAnonymous: true });

  const right = await post(t, "/two-factor/verify-totp", { code: await code() }, { cookie });
  expect(right.status).toBe(200);
  cookie = cookiesAfter(right, cookie);
  expect(await who()).toMatchObject({ email: "two@example.com" });
  const users = await t.run((ctx) => ctx.db.query("users").collect());
  expect(users.map((u) => u.bio)).toEqual(["written as a guest"]);
});

test("proving an email removes a stranger's two-factor and passkeys, but keeps your own", async () => {
  const email = "victim@example.com";
  const prove = {
    "/email-otp/verify-email": { type: "email-verification", body: { password: "owner-pass-2" } },
    "/sign-in/email-otp": { type: "sign-in", body: {} },
    "/email-otp/reset-password": { type: "forget-password", body: { password: "owner-pass-2" } },
    "own password": { type: "email-verification", body: { password: PASSWORD } },
  };
  for (const [name, { type, body }] of Object.entries(prove)) {
    const t = backend();
    await post(t, "/sign-up/email", { email, password: PASSWORD, name: "V", username: "victim" });
    const user = (await rows(t, "user"))[0]!;
    const secret = { userId: user._id, secret: "s", backupCodes: "b", verified: true };
    await t.mutation(auth.create, { input: { model: "twoFactor", data: secret } });
    const key = { publicKey: "k", credentialID: "c", counter: 0, deviceType: "d", backedUp: true };
    await t.mutation(auth.create, { input: { model: "passkey", data: { userId: user._id, ...key } } });
    const where = [{ field: "_id" as const, value: user._id }];
    await t.mutation(auth.updateOne, {
      input: { model: "user", where, update: { twoFactorEnabled: true } },
    });

    if (type === "forget-password") await post(t, "/email-otp/request-password-reset", { email });
    else await post(t, "/email-otp/send-verification-otp", { email, type });
    const path = name === "own password" ? "/email-otp/verify-email" : name;
    const proved = await post(t, path, { email, otp: codes.get(`${type} ${email}`), ...body });
    expect(proved.status, name).toBe(200);

    const kept = name === "own password";
    expect((await rows(t, "twoFactor")).length, name).toBe(kept ? 1 : 0);
    expect((await rows(t, "passkey")).length, name).toBe(kept ? 1 : 0);
    expect((await rows(t, "user"))[0], name).toMatchObject({
      emailVerified: true,
      twoFactorEnabled: kept,
    });
  }
});

const getJson = async (t: Backend, path: string, cookie: string) => {
  const r = await t.fetch(`/api/auth${path}`, { headers: { cookie, origin: SITE } });
  return { body: (await r.json()) as { challenge: string }, cookie: cookiesAfter(r, cookie) };
};

async function addPasskey(t: Backend, cookie: string, device = softwarePasskey(SITE)) {
  const options = await getJson(t, "/passkey/generate-register-options", cookie);
  const response = device.register(options.body.challenge);
  const saved = await post(t, "/passkey/verify-registration", { response }, { cookie: options.cookie });
  expect(saved.status).toBe(200);
  return { device, id: ((await saved.json()) as { id: string }).id };
}

test("passkeys: one signs in on its own, and a guest's profile comes along", async () => {
  const t = backend();
  const { device } = await addPasskey(t, await signedIn(t, "key@example.com"));
  const guest = cookiesAfter(await post(t, "/sign-in/anonymous", {}));
  await t.run(async (ctx) => {
    const row = (await ctx.db.query("users").collect()).find((u) => u.guestSince !== undefined)!;
    await ctx.db.patch("users", row._id, { bio: "written as a guest" });
  });
  const options = await getJson(t, "/passkey/generate-authenticate-options", guest);
  const response = device.signIn(options.body.challenge);
  const signedInWith = await post(t, "/passkey/verify-authentication", { response }, { cookie: options.cookie });
  expect(await signedInWith.json()).toMatchObject({ user: { email: "key@example.com" } });
  const users = await t.run((ctx) => ctx.db.query("users").collect());
  expect(users.map((u) => u.bio)).toEqual(["written as a guest"]);
});

test("passkeys: the Android app can add one and sign in with it", async () => {
  const certificate = Buffer.alloc(32, 0xfb);
  vi.stubEnv("ANDROID_PACKAGE", "com.example.app");
  vi.stubEnv(
    "ANDROID_SHA256_FINGERPRINTS",
    certificate.toString("hex").match(/../g)!.join(":").toUpperCase(),
  );
  const t = backend();
  const app = softwarePasskey(`android:apk-key-hash:${certificate.toString("base64url")}`, SITE);
  await addPasskey(t, await signedIn(t, "android@example.com"), app);
  const options = await getJson(t, "/passkey/generate-authenticate-options", "");
  const response = app.signIn(options.body.challenge);
  const r = await post(
    t,
    "/passkey/verify-authentication",
    { response },
    { cookie: options.cookie },
  );
  expect(await r.json()).toMatchObject({ user: { email: "android@example.com" } });
  const [link] = await (await t.fetch("/.well-known/assetlinks.json")).json();
  expect(link.target.package_name).toBe("com.example.app");
});

test("an email link opened without the app shows a page", async () => {
  const r = await backend().fetch("/reset-password?email=a%40example.com&otp=123456");
  expect(r.status).toBe(200);
  expect(await r.text()).toContain("on your phone");
});

test("deleting an account deletes its two-factor secret and passkeys", async () => {
  const t = backend();
  const { cookie } = await withTwoFactor(t, "two@example.com");
  await addPasskey(t, cookie);
  expect((await rows(t, "twoFactor")).length).toBe(1);
  expect((await rows(t, "passkey")).length).toBe(1);
  await t.run(async (ctx) => {
    const user = (await ctx.db.query("users").first())!;
    await ctx.db.patch("users", user._id, { deletedAt: Date.now() });
  });
  vi.setSystemTime(Date.now() + ACCOUNT_DELETION_GRACE_MS + DAY);
  await nightly(t);
  expect(await rows(t, "twoFactor")).toEqual([]);
  expect(await rows(t, "passkey")).toEqual([]);
});

const everyRoute = (t: Backend) =>
  t.run(async (ctx) =>
    Object.values(
      createAuth(ctx as never).api as Record<
        string,
        { path?: string; options?: { method?: unknown; metadata?: { SERVER_ONLY?: boolean } } }
      >,
    ).flatMap((e) =>
      e.path && !e.options?.metadata?.SERVER_ONLY && String(e.options?.method).includes("POST")
        ? [e.path]
        : [],
    ),
  );
const all = {
  name: "Changed",
  image: "https://evil.example/x.png",
  email: "new@example.com",
  newEmail: "new@example.com",
  username: "changed",
  displayUsername: "changed",
  currentPassword: PASSWORD,
  newPassword: "another-pass-2",
  password: PASSWORD,
  providerId: "credential",
  provider: "apple",
  otp: "000000",
  type: "email-verification",
  token: "x",
  accountId: "x",
};

const attacks = [
  all,
  { name: "Changed" },
  { image: all.image },
  { username: "changed" },
  { displayUsername: "changed" },
  { name: "Changed", username: "changed" },
  { newEmail: all.newEmail },
];

test("pending deletion: no auth route can change the account", async () => {
  const t = backend();
  const cookie = await signedIn(t, "pending@example.com");
  const passkey = await addPasskey(t, cookie);
  await t.run(async (ctx) => {
    const u = (await ctx.db.query("users").first())!;
    await ctx.db.patch("users", u._id, { deletedAt: Date.now() });
  });
  const snapshot = async () => ({
    user: await rows(t, "user"),
    account: await rows(t, "account"),
    twoFactor: await rows(t, "twoFactor"),
    passkey: await rows(t, "passkey"),
  });
  const before = await snapshot();
  const routes = await everyRoute(t);
  expect(routes.length).toBeGreaterThan(25);
  for (const attack of [...attacks, { id: passkey.id, name: "Changed" }])
    for (const path of routes.filter(
      (p) =>
        ![
          "/sign-out",
          "/revoke-session",
          "/revoke-sessions",
          "/revoke-other-sessions",
          "/sign-up/email",
          "/sign-in/anonymous",
        ].includes(p),
    )) {
      await post(t, path, attack, { cookie });
      expect(await snapshot(), path).toEqual(before);
    }
}, 60_000);

test("guests: no auth route can give a guest an email, username or password", async () => {
  const t = backend();
  const r = await post(t, "/sign-in/anonymous", {});
  const cookie = r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const pick = async () =>
    (await rows(t, "user")).map(({ email, username, displayUsername, emailVerified }) => ({
      email,
      username,
      displayUsername,
      emailVerified,
    }));
  const before = await pick();
  const routes = await everyRoute(t);
  for (const attack of attacks)
    for (const path of routes.filter(
      (p) =>
        ![
          "/sign-out",
          "/revoke-session",
          "/revoke-sessions",
          "/delete-anonymous-user",
          "/sign-up/email",
          "/sign-in/anonymous",
        ].includes(p),
    )) {
      await post(t, path, attack, { cookie });
      expect(await pick(), path).toEqual(before);
      expect(await rows(t, "account"), path).toEqual([]);
    }
}, 60_000);

test("sign-in limits: one phone using up its tries doesn't block another", async () => {
  const t = backend();
  const tryFrom = async (ip: string) =>
    (
      await t.withRequestMetadata({ ip }).fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "content-type": "application/json", origin: SITE },
        body: "{}",
      })
    ).status;
  for (let i = 0; i < 5; i++) expect(await tryFrom("203.0.113.7")).not.toBe(429);
  expect(await tryFrom("203.0.113.7")).toBe(429);
  expect(await tryFrom("198.51.100.4")).not.toBe(429);
});

test("sign-in limits: many phones on one network can all check their session", async () => {
  const t = backend().withRequestMetadata({ ip: "203.0.113.7" });
  for (let i = 0; i < 150; i++) {
    const { status } = await t.fetch("/api/auth/get-session", { headers: { origin: SITE } });
    expect(status, `check ${i + 1}`).toBe(200);
  }
});

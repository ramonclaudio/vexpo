import * as fc from "fast-check";
import { ConvexError } from "convex/values";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  APP_LINK_PATHS,
  OTP_EXPIRY_MINUTES,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  UNVERIFIED_ACCOUNT_TTL_MS,
  UNVERIFIED_CLAIM_HOLD_MS,
  USERNAME_MAX_LENGTH,
  isReservedUsername,
  isValidUsernameFormat,
} from "@/convex/constants";
import { isAcceptablePassword } from "@/convex/claimProof";
import { resolveAppGate } from "@/lib/app-gate";
import { claimPasswordFor, holdClaimPassword, releaseClaimPassword } from "@/lib/claim-password";
import { formatError } from "@/lib/convex-error";
import { resolveDeepLink } from "@/lib/deep-link";
import { maskOtp, maskUsername } from "@/lib/masks";
import { otpErrorInfo } from "@/lib/otp-errors";
import { recordOtpRequest, wasOtpRequested } from "@/lib/otp-requests";
import { parseSignUp } from "@/lib/validation";
import { clearStorage, createStorage, isBoolean } from "@/lib/storage";

const links = vi.hoisted(() => ({
  parse(url: string) {
    const u = new URL(url, "relative://base");
    const custom = !/^https?:$/.test(u.protocol);
    const queryParams = Object.fromEntries(u.searchParams);
    if (url.startsWith("/"))
      return { scheme: null, hostname: null, path: u.pathname.slice(1), queryParams };
    return {
      scheme: u.protocol.slice(0, -1),
      hostname: u.hostname,
      path: u.pathname.replace(/^\//, "") || null,
      queryParams,
      custom,
    };
  },
  unwrapDevLaunchURL: (url: string) => url,
}));
vi.mock("expo-linking", () => links);
vi.mock("expo-sqlite/localStorage/install", () => ({}));

const MINUTE = 60_000;
const db = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => db.get(k) ?? null,
  setItem: (k: string, v: string) => void db.set(k, v),
  clear: () => db.clear(),
});

const email = fc
  .tuple(
    fc.stringMatching(/^[a-zA-Z0-9][a-zA-Z0-9_+-]{0,12}$/),
    fc.stringMatching(/^[a-zA-Z0-9]{1,10}$/),
    fc.constantFrom("com", "dev", "co.uk"),
  )
  .map(([a, b, c]) => `${a}@${b}.${c}`);
const text = fc.oneof(
  fc.constantFrom("admin", "Root", " support ", "WWW", "null"),
  fc.string({ unit: "binary" }),
  fc.string(),
  fc.stringMatching(/^[a-zA-Z0-9._ İıﬀ٣]{0,40}$/u),
);

beforeEach(() => {
  clearStorage();
  releaseClaimPassword();
});
afterEach(() => void vi.useRealTimers());

test("app gate: every input lands on one screen, and nothing hides a pending deletion", () => {
  for (const isPending of [true, false])
    for (const isAuthenticated of [true, false])
      for (const seen of [true, false])
        for (const me of [undefined, null, {}, { deletedAt: 1 }]) {
          const want = !isAuthenticated
            ? isPending
              ? "loading"
              : "signed-out"
            : me === undefined
              ? "loading"
              : me && "deletedAt" in me
                ? "restore"
                : seen
                  ? "app"
                  : "welcome";
          expect(resolveAppGate({ isPending, isAuthenticated, me, seen })).toBe(want);
        }
});

test("storage: the cache always equals the database", async () => {
  const stored = fc.record({
    key: fc.constantFrom("a", "b"),
    op: fc.constantFrom("set", "clear", "corrupt", "reopen"),
    value: fc.boolean(),
    junk: text,
  });
  await fc.assert(
    fc.property(fc.array(stored, { maxLength: 30 }), (ops) => {
      clearStorage();
      const open = () => ({
        a: createStorage("a", false, isBoolean),
        b: createStorage("b", false, isBoolean),
      });
      let stores = open();
      const model: Record<string, boolean> = { a: false, b: false };
      for (const { key, op, value, junk } of ops) {
        const k = key as "a" | "b";
        if (op === "set") {
          stores[k].set(value);
          model[k] = value;
        }
        if (op === "clear") {
          clearStorage();
          model.a = model.b = false;
        }
        if (op === "reopen") stores = open();
        if (op === "corrupt") {
          clearStorage();
          model.a = model.b = false;
          db.set(k, junk);
          if (junk.trim() === "true") model[k] = true;
        }
        expect({ a: stores.a.get(), b: stores.b.get() }).toEqual(model);
      }
    }),
  );
});

describe("codes", () => {
  test("a code request counts for as long as its code works, and no longer", async () => {
    await fc.assert(
      fc.property(
        email,
        fc.integer({ min: -60 * MINUTE, max: 60 * MINUTE }),
        (address, elapsed) => {
          vi.useFakeTimers({ now: 1_800_000_000_000 });
          clearStorage();
          recordOtpRequest(address, "sign-in");
          vi.setSystemTime(1_800_000_000_000 + elapsed);
          expect(wasOtpRequested(` ${address.toUpperCase()} `, "sign-in")).toBe(
            elapsed >= 0 && elapsed < OTP_EXPIRY_MINUTES * MINUTE,
          );
          expect(wasOtpRequested(address, "forget-password")).toBe(false);
        },
      ),
    );
  });
  test("masking keeps six ASCII digits and is stable", async () => {
    await fc.assert(
      fc.property(text, (s) => {
        const m = maskOtp(s);
        expect(m).toMatch(/^[0-9]{0,6}$/);
        expect(maskOtp(m)).toBe(m);
      }),
    );
  });
  test("a rate limit is never reported as a wrong code", async () => {
    await fc.assert(
      fc.property(
        fc.option(fc.constantFrom("INVALID_OTP", "OTP_EXPIRED", "TOO_MANY_ATTEMPTS", "OTHER"), {
          nil: undefined,
        }),
        (code) => {
          expect(otpErrorInfo({ code, status: 429 })).toMatchObject({
            badCode: false,
            requestNew: false,
          });
        },
      ),
    );
  });
});

const signUp = {
  name: "Ada",
  username: "",
  email: "ada@example.com",
  password: "x".repeat(PASSWORD_MIN_LENGTH),
};

test("usernames: typed text becomes something the server accepts, or fails the form first", async () => {
  await fc.assert(
    fc.property(text, (typed) => {
      const masked = maskUsername(typed);
      expect(maskUsername(masked)).toBe(masked);
      expect(masked.length).toBeLessThanOrEqual(USERNAME_MAX_LENGTH);
      const form = parseSignUp({ ...signUp, username: typed });
      if (form.success && form.data.username)
        expect(
          isValidUsernameFormat(form.data.username) && !isReservedUsername(form.data.username),
        ).toBe(true);
      const direct = parseSignUp({ ...signUp, username: masked });
      if (masked)
        expect(direct.success).toBe(isValidUsernameFormat(masked) && !isReservedUsername(masked));
    }),
    { numRuns: 500 },
  );
});

test("passwords: the form and the server agree at every length", () => {
  for (let length = 0; length <= PASSWORD_MAX_LENGTH + 5; length++) {
    const password = "x".repeat(length);
    expect(parseSignUp({ ...signUp, password }).success, `${length} characters`).toBe(
      isAcceptablePassword(password),
    );
  }
});

test("claim password: only the address that signed up gets it back", async () => {
  await fc.assert(
    fc.property(email, email, fc.string(), (a, b, p) => {
      holdClaimPassword(` ${a.toUpperCase()}`, p);
      expect(claimPasswordFor(a)).toBe(p);
      if (a.toLowerCase() !== b.toLowerCase()) expect(claimPasswordFor(b)).toBeUndefined();
      releaseClaimPassword();
      expect(claimPasswordFor(a)).toBeUndefined();
    }),
  );
});

test("deep links: every published path opens from every kind of link, with its values intact", async () => {
  await fc.assert(
    fc.property(
      fc.constantFrom(...APP_LINK_PATHS),
      fc.constantFrom("https://x.convex.site", "vexpo:/", ""),
      email,
      fc.stringMatching(/^[0-9]{6}$/),
      (path, base, address, otp) => {
        const query = new URLSearchParams({ email: address, otp });
        const link = resolveDeepLink(`${base}${path}?${query}`);
        expect(link.href).not.toBeNull();
        expect(link.params).toEqual({ email: address, otp });
      },
    ),
    { numRuns: 300 },
  );
});

test("deep links: anything else opens nothing and never throws", async () => {
  const known = new Set<string>(APP_LINK_PATHS);
  await fc.assert(
    fc.property(
      fc.oneof(
        fc.webUrl(),
        text,
        fc.string().map((s) => `vexpo://${s}`),
      ),
      (url) => {
        const { href } = resolveDeepLink(url);
        if (href === null) return;
        const u = links.parse(url);
        const raw =
          "/" +
          (u.custom ? [u.hostname, u.path].filter(Boolean).join("/") : (u.path ?? "")).replace(
            /\/+$/,
            "",
          );
        expect(known.has(raw === "/" ? "/" : raw.replace(/^\/\//, "/"))).toBe(true);
      },
    ),
    { numRuns: 500 },
  );
});

test("errors: people never see raw JSON or an empty message", async () => {
  const data = fc.oneof(
    fc.string(),
    fc.record({ kind: fc.constant("RateLimited"), retryAfter: fc.nat() }),
    fc.record({ message: fc.string() }),
    fc.constant(null),
    fc.integer(),
    fc.array(fc.string()),
  );
  await fc.assert(
    fc.property(data, (d) => {
      const shown = formatError(new ConvexError(d as never));
      expect(shown.length).toBeGreaterThan(0);
      if (d && typeof d === "object" && "kind" in d)
        expect(shown).toBe("Too many tries. Wait a minute and try again.");
      expect(formatError(new Error(JSON.stringify(d)))).toBe(
        "Something went wrong. Please try again.",
      );
    }),
  );
});

test("time limits agree with each other", () => {
  expect(UNVERIFIED_CLAIM_HOLD_MS).toBeGreaterThanOrEqual(OTP_EXPIRY_MINUTES * MINUTE);
  expect(UNVERIFIED_ACCOUNT_TTL_MS).toBeGreaterThan(UNVERIFIED_CLAIM_HOLD_MS);
});

test("Maestro flows stay signed out and send nothing to the backend", () => {
  const flows = import.meta.glob<string>("../.maestro/*.yaml", {
    query: "?raw",
    import: "default",
    eager: true,
  });
  expect(Object.keys(flows)).not.toHaveLength(0);
  for (const [name, flow] of Object.entries(flows))
    expect(flow, name).not.toMatch(/inputText|Continue as guest/);
});

test("Search lists every screen people can open", async () => {
  const files = import.meta.glob<string>("../src/app/**/*.tsx", {
    query: "?raw",
    import: "default",
  });
  const search = await files["../src/app/(app)/(tabs)/(search)/index.tsx"]!();
  const unlisted = [
    "(tabs)/(search)",
    "welcome",
    "restore-account",
    "profile/change-password",
    "profile/two-factor",
    "profile/passkeys",
  ];
  const missing = Object.keys(files)
    .filter((f) => f.startsWith("../src/app/(app)/") && !/_layout|\/auth\//.test(f))
    .map((f) => f.slice("../src/app/(app)/".length).replace(/(\/index)?\.tsx$/, ""))
    .filter((s) => !unlisted.includes(s) && !search.includes(`href: "/(app)/${s}"`));
  expect(missing, "add these to DESTINATIONS in the Search screen").toEqual([]);
});

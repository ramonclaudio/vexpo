import { passkey } from "@better-auth/passkey";
import { expo } from "@better-auth/expo";
import { createClient } from "@convex-dev/better-auth";
import type { AuthFunctions, GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { requireRunMutationCtx } from "@convex-dev/better-auth/utils";
import type { BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";
import { anonymous, emailOTP, haveIBeenPwned, twoFactor, username } from "better-auth/plugins";
import { ConvexError, v } from "convex/values";

import { components, internal } from "./_generated/api";
import type { DataModel, Doc } from "./_generated/dataModel";
import { internalQuery, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import authConfig from "./auth.config";
import { findAuthDoc } from "./authAdapter";
import authSchema from "./betterAuth/schema";
import {
  claimProof,
  isAcceptablePassword,
  removeUnprovenSignInMethods,
  settleUnprovenPassword,
} from "./claimProof";
import type { ClaimProof, HookCtx } from "./claimProof";
import {
  CLIENT_IP_HEADER,
  GUEST_NAME,
  OTP_EXPIRY_MINUTES,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USERNAME_FORMAT_REGEX,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  isReservedUsername,
  isValidUsernameFormat,
} from "./constants";
import { sendAuthOTP, sendExistingAccountNotice } from "./email";
import { env } from "./env";
import { keepGuestDuringTwoFactor } from "./guestTwoFactor";
import schema from "./schema";

const ONE_MINUTE = 60;
const ONE_HOUR = 60 * ONE_MINUTE;
const ONE_DAY = 24 * ONE_HOUR;
const SEVEN_DAYS = 7 * ONE_DAY;
const TEN_MINUTES = 10 * ONE_MINUTE;

export const SESSION_MAX_AGE_MS = SEVEN_DAYS * 1000;
const SIGN_IN_ALERT_DELAY_MS = 5000;

const authFunctions: AuthFunctions = internal.auth;

export async function getUserByAuthId(
  ctx: QueryCtx | MutationCtx,
  authId: string,
): Promise<Doc<"users"> | null> {
  return await ctx.db
    .query("users")
    .withIndex("by_authId", (q) => q.eq("authId", authId))
    .unique();
}

async function purgeAppUser(ctx: MutationCtx, authId: string): Promise<void> {
  const user = await getUserByAuthId(ctx, authId);
  if (user) await deleteAppUser(ctx, user);
}

export async function deleteAppUser(ctx: MutationCtx, user: Doc<"users">): Promise<void> {
  if (user.avatar) await ctx.storage.delete(user.avatar);
  await ctx.db.delete("users", user._id);
}

const accountFlagsValidator = v.object({ guest: v.boolean(), pending: v.boolean() });
type AccountFlags = typeof accountFlagsValidator.type;

async function readAccountFlags(ctx: QueryCtx | MutationCtx, authId: string): Promise<AccountFlags> {
  const user = await getUserByAuthId(ctx, authId);
  return { guest: user?.guestSince !== undefined, pending: user?.deletedAt !== undefined };
}

export const accountFlags = internalQuery({
  args: { authId: v.string() },
  returns: accountFlagsValidator,
  handler: async (ctx, { authId }) => await readAccountFlags(ctx, authId),
});

const ACCOUNT_CHANGE_PATHS = new Set([
  "/update-user",
  "/change-password",
  "/change-email",
  "/email-otp/request-email-change",
  "/email-otp/change-email",
  "/link-social",
  "/unlink-account",
  "/two-factor/enable",
  "/two-factor/disable",
  "/two-factor/get-totp-uri",
  "/two-factor/generate-backup-codes",
  "/passkey/generate-register-options",
  "/passkey/verify-registration",
  "/passkey/update-passkey",
  "/passkey/delete-passkey",
]);

const IDENTITY_FIELDS = ["email", "username", "displayUsername"];

function guestMayNotChange(path: string, body: unknown): boolean {
  if (path !== "/update-user") return true;
  return !!body && typeof body === "object" && IDENTITY_FIELDS.some((key) => key in body);
}

async function flagsFor(ctx: GenericCtx<DataModel>, authId: string): Promise<AccountFlags> {
  if ("db" in ctx) return await readAccountFlags(ctx, authId);
  return await ctx.runQuery(internal.auth.accountFlags, { authId });
}

function bearerSessionToken(hookCtx: HookCtx): string | undefined {
  const header = hookCtx.headers?.get("authorization");
  if (!header || header.slice(0, 7).toLowerCase() !== "bearer ") return undefined;
  const value = header.slice(7).trim();
  try {
    return decodeURIComponent(value).split(".")[0] || undefined;
  } catch {
    return value.split(".")[0] || undefined;
  }
}

async function actingUsers(hookCtx: HookCtx): Promise<{ id: string; isAnonymous: boolean }[]> {
  const users: { id: string; isAnonymous: boolean }[] = [];
  const add = (user: { id: string; isAnonymous?: boolean | null }) =>
    users.push({ id: user.id, isAnonymous: !!user.isAnonymous });
  const session = await getSessionFromCtx(hookCtx);
  if (session) add(session.user);
  const token = bearerSessionToken(hookCtx);
  if (token) {
    const found = await hookCtx.context.internalAdapter.findSession(token);
    if (found) add(found.user);
  }
  return users;
}

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signUpClaimEmail(path: string, body: unknown): string {
  if (path !== "/sign-up/email" || !body || typeof body !== "object") return "";
  const { email, password } = body as { email?: unknown; password?: unknown };
  if (typeof email !== "string" || !EMAIL_FORMAT.test(email)) return "";
  if (typeof password !== "string") return "";
  if (!isAcceptablePassword(password)) return "";
  return email.toLowerCase();
}

function idTokenWithoutNonce(path: string, body: unknown): boolean {
  if (path !== "/sign-in/social" || !body || typeof body !== "object") return false;
  const idToken = (body as { idToken?: unknown }).idToken;
  return !!idToken && typeof idToken === "object" && !(idToken as { nonce?: unknown }).nonce;
}

function requestsPasswordResetCode(path: string, body: unknown): boolean {
  return (
    path === "/email-otp/send-verification-otp" &&
    !!body &&
    typeof body === "object" &&
    (body as { type?: unknown }).type === "forget-password"
  );
}

export const authComponent = createClient<DataModel, typeof authSchema>(components.betterAuth, {
  local: { schema: authSchema },
  authFunctions,
  triggers: {
    user: {
      onCreate: async (ctx, authUser) => {
        const now = Date.now();
        const isAnonymous = !!authUser.isAnonymous;
        await ctx.db.insert("users", {
          authId: authUser._id,
          createdAt: now,
          updatedAt: now,
          guestSince: isAnonymous ? now : undefined,
          awaitingVerification:
            !isAnonymous && env.requireEmailVerification && !authUser.emailVerified ? true : undefined,
        });
      },
      onDelete: async (ctx, authUser) => {
        await purgeAppUser(ctx, authUser._id);
      },
    },
    ...(env.pushNotifications && {
      session: {
        onCreate: async (ctx, session) => {
          await ctx.scheduler.runAfter(SIGN_IN_ALERT_DELAY_MS, internal.push.announceSignIn, {
            sessionId: session._id,
          });
        },
        onDelete: async (ctx, session) => {
          await ctx.scheduler.runAfter(0, internal.push.sessionEnded, { sessionId: session._id });
        },
      },
    }),
  },
});

export const { onCreate, onDelete } = authComponent.triggersApi();

function androidOrigin(fingerprint: string): string {
  const bytes = fingerprint.split(":").map((hex) => parseInt(hex, 16));
  const hash = btoa(String.fromCharCode(...bytes));
  return `android:apk-key-hash:${hash.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

export const createAuth = (ctx: GenericCtx<DataModel>) => {
  let proof: ClaimProof | undefined;
  let knewPassword = false;
  let provesEmail = false;
  const linkGuest = async (guestAuthId: string, authId: string) => {
    await requireRunMutationCtx(ctx).runMutation(internal.users.mergeGuestData, {
      guestAuthId,
      authId,
    });
  };
  return betterAuth({
    baseURL: env.convexSiteUrl,
    secret: env.authSecret,
    trustedOrigins: [
      env.siteUrl,
      ...env.android.certificates.map(androidOrigin),
    ],
    database: authComponent.adapter(ctx),
    hooks: {
      before: createAuthMiddleware(async (hookCtx) => {
        proof = claimProof(hookCtx);
        if (requestsPasswordResetCode(hookCtx.path, hookCtx.body)) {
          throw new APIError("BAD_REQUEST", { message: "Use request-password-reset instead." });
        }
        if (idTokenWithoutNonce(hookCtx.path, hookCtx.body)) {
          throw new APIError("BAD_REQUEST", { message: "Sign in with Apple needs a nonce." });
        }
        const signUpEmail = env.requireEmailVerification
          ? signUpClaimEmail(hookCtx.path, hookCtx.body)
          : "";
        if (signUpEmail) {
          await requireRunMutationCtx(ctx).runMutation(internal.users.releaseUnverifiedClaim, {
            email: signUpEmail,
          });
        }
        if (!ACCOUNT_CHANGE_PATHS.has(hookCtx.path)) return;
        for (const user of await actingUsers(hookCtx)) {
          const flags = await flagsFor(ctx, user.id);
          if ((flags.guest || user.isAnonymous) && guestMayNotChange(hookCtx.path, hookCtx.body)) {
            throw new APIError("FORBIDDEN", { message: "Create an account to change this." });
          }
          if (flags.pending) {
            throw new APIError("FORBIDDEN", {
              message: "This account is scheduled for deletion. Restore it to make changes.",
            });
          }
        }
      }),
    },
    disabledPaths: ["/forget-password/email-otp"],
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: env.requireEmailVerification,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      autoSignIn: !env.requireEmailVerification,
      revokeSessionsOnPasswordReset: true,
      onExistingUserSignUp: async ({ user }) => {
        await sendExistingAccountNotice(ctx, user.email);
      },
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      beforeEmailVerification: async (user) => {
        if (proof) ({ knewPassword } = await settleUnprovenPassword(proof, user));
      },
    },
    databaseHooks: {
      user: {
        update: {
          before: async (data) => {
            provesEmail =
              data.emailVerified === true && (proof ? !knewPassword : data.email === undefined);
          },
          after: async (user) => {
            if (provesEmail) await removeUnprovenSignInMethods(requireRunMutationCtx(ctx), user.id);
          },
        },
      },
    },
    socialProviders:
      process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET
        ? {
            apple: {
              clientId: process.env.APPLE_CLIENT_ID,
              clientSecret: process.env.APPLE_CLIENT_SECRET,
              appBundleIdentifier: process.env.APP_BUNDLE_ID,
            },
          }
        : {},
    session: {
      expiresIn: SEVEN_DAYS,
      updateAge: ONE_DAY,
      freshAge: TEN_MINUTES,
    },
    advanced: { ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: ONE_MINUTE,
      max: 100,
      customRules: {
        "/sign-in/email-otp": { window: ONE_MINUTE, max: 3 },
        "/sign-in/*": { window: ONE_MINUTE, max: 5 },
        "/sign-up/*": { window: ONE_MINUTE, max: 3 },
        "/email-otp/request-password-reset": { window: ONE_HOUR, max: 3 },
        "/email-otp/reset-password": { window: ONE_MINUTE, max: 3 },
        "/email-otp/send-verification-otp": { window: ONE_MINUTE, max: 3 },
        "/email-otp/request-email-change": { window: ONE_MINUTE, max: 3 },
        "/email-otp/change-email": { window: ONE_MINUTE, max: 3 },
        "/list-sessions": { window: ONE_MINUTE, max: 30 },
        "/get-session": false,
      },
    },
    plugins: [
      convex({ authConfig }),
      haveIBeenPwned({
        customPasswordCompromisedMessage:
          "This password has appeared in a data breach. Choose a different one.",
      }),
      emailOTP({
        otpLength: 6,
        expiresIn: OTP_EXPIRY_MINUTES * ONE_MINUTE,
        overrideDefaultEmailVerification: true,
        disableSignUp: true,
        storeOTP: "hashed",
        changeEmail: { enabled: true },
        sendVerificationOTP: async ({ email, otp, type }) => {
          await sendAuthOTP(ctx, { email, otp, type });
        },
      }),
      username({
        minUsernameLength: USERNAME_MIN_LENGTH,
        maxUsernameLength: USERNAME_MAX_LENGTH,
        validationOrder: { username: "post-normalization" },
        usernameValidator: (normalized) => {
          if (isReservedUsername(normalized)) return false;
          return USERNAME_FORMAT_REGEX.test(normalized);
        },
        displayUsernameValidator: (displayUsername) => isValidUsernameFormat(displayUsername.toLowerCase()) && !isReservedUsername(displayUsername),
      }),
      twoFactor({ issuer: env.appName }),
      passkey({ rpName: env.appName }),
      ...(env.guestMode
        ? [
            anonymous({
              generateName: () => GUEST_NAME,
              onLinkAccount: ({ anonymousUser, newUser }) =>
                linkGuest(anonymousUser.user.id, newUser.user.id),
            }),
            keepGuestDuringTwoFactor(linkGuest),
          ]
        : []),
      expo(),
    ],
  } satisfies BetterAuthOptions);
};

export async function safeGetAuthenticatedUser(
  ctx: QueryCtx | MutationCtx,
): Promise<AuthUser | undefined> {
  const authUser = await authComponent.safeGetAuthUser(ctx);
  if (!authUser) return undefined;

  const user = await getUserByAuthId(ctx, authUser._id);
  if (!user) return undefined;

  const hasUploadedAvatar = !!user.avatar;
  const avatarUrl = hasUploadedAvatar
    ? await ctx.storage.getUrl(user.avatar!)
    : (authUser.image ?? null);

  return {
    ...user,
    authUserId: authUser._id,
    isAnonymous: !!authUser.isAnonymous,
    email: authUser.email,
    name: authUser.name,
    emailVerified: authUser.emailVerified,
    image: authUser.image ?? null,
    username: authUser.username ?? null,
    displayUsername: authUser.displayUsername ?? null,
    avatarUrl,
    hasUploadedAvatar,
  };
}

export async function requireAuthenticatedUser(ctx: QueryCtx | MutationCtx): Promise<AuthUser> {
  const user = await safeGetAuthenticatedUser(ctx);
  if (!user) throw new ConvexError("Authentication required");
  return user;
}

export const authUserValidator = schema.doc("users").extend({
  authUserId: v.string(),
  isAnonymous: v.boolean(),
  email: v.string(),
  name: v.string(),
  emailVerified: v.boolean(),
  image: v.union(v.string(), v.null()),
  username: v.union(v.string(), v.null()),
  displayUsername: v.union(v.string(), v.null()),
  avatarUrl: v.union(v.string(), v.null()),
  hasUploadedAvatar: v.boolean(),
});
export type AuthUser = typeof authUserValidator.type;

export const hasPassword = query({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const authUser = await authComponent.safeGetAuthUser(ctx);
    if (!authUser) return false;
    const credential = await findAuthDoc(ctx, "account", [
      { field: "userId", value: authUser._id },
      { field: "providerId", value: "credential", connector: "AND" },
    ]);
    return credential !== null;
  },
});

export const getEnabledProviders = query({
  args: {},
  returns: v.object({
    apple: v.boolean(),
    emailFeatures: v.boolean(),
    guest: v.boolean(),
    push: v.boolean(),
    passkeys: v.object({ ios: v.boolean(), android: v.boolean() }),
  }),
  handler: async () => {
    const apple = !!process.env.APPLE_CLIENT_ID && !!process.env.APPLE_CLIENT_SECRET;
    const emailFeatures = env.requireEmailVerification;
    const isSecure = env.convexSiteUrl.startsWith("https://");
    const passkeys = {
      ios: isSecure && !!process.env.APPLE_TEAM_ID && !!process.env.APP_BUNDLE_ID,
      android: isSecure && !!env.android.package && env.android.certificates.length > 0,
    };
    return { apple, emailFeatures, guest: env.guestMode, push: env.pushNotifications, passkeys };
  },
});

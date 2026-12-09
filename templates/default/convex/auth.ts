import { expo } from "@better-auth/expo";
import { createClient } from "@convex-dev/better-auth";
import type { AuthFunctions, GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { requireRunMutationCtx } from "@convex-dev/better-auth/utils";
import type { BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";
import { anonymous, emailOTP, username } from "better-auth/plugins";
import { ConvexError, v } from "convex/values";

import { components, internal } from "./_generated/api";
import type { DataModel, Doc } from "./_generated/dataModel";
import { internalQuery, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import authConfig from "./auth.config";
import {
  GUEST_NAME,
  USERNAME_FORMAT_REGEX,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  isReservedUsername,
  isValidUsernameFormat,
} from "./constants";
import { sendAuthOTP, sendExistingAccountNotice } from "./email";
import { env } from "./env";

const ONE_MINUTE = 60;
const ONE_HOUR = 60 * ONE_MINUTE;
const ONE_DAY = 24 * ONE_HOUR;
const SEVEN_DAYS = 7 * ONE_DAY;
const TEN_MINUTES = 10 * ONE_MINUTE;
const FIVE_MINUTES = 5 * ONE_MINUTE;
const MIN_PASSWORD_LENGTH = 10;
const MAX_PASSWORD_LENGTH = 128;

export const SESSION_MAX_AGE_MS = SEVEN_DAYS * 1000;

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

export async function purgeAppUser(ctx: MutationCtx, authId: string): Promise<void> {
  const user = await getUserByAuthId(ctx, authId);
  if (!user) return;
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

type HookCtx = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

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
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) return "";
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

export type AuthUser = Doc<"users"> & {
  authUserId: string;
  isAnonymous: boolean;
  email: string;
  name: string;
  emailVerified: boolean;
  image: string | null;
  username: string | null;
  displayUsername: string | null;
  avatarUrl: string | null;
  hasUploadedAvatar: boolean;
};

export const authComponent = createClient<DataModel>(components.betterAuth, {
  authFunctions,
  triggers: {
    user: {
      onCreate: async (ctx, authUser) => {
        const now = Date.now();
        const isAnonymous = !!(authUser as { isAnonymous?: boolean | null }).isAnonymous;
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
  },
});

export const { onCreate, onDelete } = authComponent.triggersApi();

export const createAuth = (ctx: GenericCtx<DataModel>) =>
  betterAuth({
    baseURL: env.convexSiteUrl,
    // The prod build's origin is SITE_URL and the dev build's is that scheme plus "dev"
    // (app.config.ts). Convex runs every deployment with NODE_ENV=production, so the dev
    // origin can't be gated on the environment.
    trustedOrigins: [env.siteUrl, env.siteUrl.replace("://", "dev://")],
    database: authComponent.adapter(ctx),
    hooks: {
      before: createAuthMiddleware(async (hookCtx) => {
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
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: MAX_PASSWORD_LENGTH,
      autoSignIn: !env.requireEmailVerification,
      revokeSessionsOnPasswordReset: true,
      onExistingUserSignUp: async ({ user }) => {
        await sendExistingAccountNotice(ctx, user.email);
      },
    },
    emailVerification: {
      autoSignInAfterVerification: true,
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
    rateLimit: {
      enabled: true,
      storage: "database",
      window: ONE_MINUTE,
      max: 100,
      customRules: {
        "/sign-in/*": { window: ONE_MINUTE, max: 5 },
        "/sign-up/*": { window: ONE_MINUTE, max: 3 },
        "/email-otp/request-password-reset": { window: ONE_HOUR, max: 3 },
        "/email-otp/reset-password": { window: ONE_MINUTE, max: 3 },
        "/email-otp/send-verification-otp": { window: ONE_MINUTE, max: 3 },
        "/email-otp/request-email-change": { window: ONE_MINUTE, max: 3 },
        "/email-otp/change-email": { window: ONE_MINUTE, max: 3 },
        "/list-sessions": { window: ONE_MINUTE, max: 30 },
        "/get-session": { window: ONE_MINUTE, max: 60 },
      },
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["x-forwarded-for"],
      },
    },
    plugins: [
      convex({ authConfig }),
      emailOTP({
        otpLength: 6,
        expiresIn: FIVE_MINUTES,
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
      ...(env.guestMode
        ? [
            anonymous({
              generateName: () => GUEST_NAME,
              onLinkAccount: async ({ anonymousUser, newUser }) => {
                await requireRunMutationCtx(ctx).runMutation(internal.users.mergeGuestData, {
                  guestAuthId: anonymousUser.user.id,
                  authId: newUser.user.id,
                });
              },
            }),
          ]
        : []),
      expo(),
    ],
  } satisfies BetterAuthOptions);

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
    isAnonymous: !!(authUser as { isAnonymous?: boolean | null }).isAnonymous,
    email: authUser.email,
    name: authUser.name,
    emailVerified: authUser.emailVerified,
    image: authUser.image ?? null,
    username: (authUser as { username?: string | null }).username ?? null,
    displayUsername: (authUser as { displayUsername?: string | null }).displayUsername ?? null,
    avatarUrl,
    hasUploadedAvatar,
  };
}

export async function requireAuthenticatedUser(ctx: QueryCtx | MutationCtx): Promise<AuthUser> {
  const user = await safeGetAuthenticatedUser(ctx);
  if (!user) throw new ConvexError("Authentication required");
  return user;
}

export const authUserValidator = v.object({
  _id: v.id("users"),
  _creationTime: v.number(),
  authId: v.string(),
  bio: v.optional(v.string()),
  avatar: v.optional(v.id("_storage")),
  createdAt: v.number(),
  updatedAt: v.number(),
  deletedAt: v.optional(v.number()),
  guestSince: v.optional(v.number()),
  awaitingVerification: v.optional(v.boolean()),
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

export const hasPassword = query({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const user = await safeGetAuthenticatedUser(ctx);
    if (!user) return false;
    const { auth, headers } = await authComponent.getAuth(createAuth, ctx);
    const accounts = await auth.api.listUserAccounts({ headers });
    return accounts.some((account) => account.providerId === "credential");
  },
});

export const getEnabledProviders = query({
  args: {},
  returns: v.object({ apple: v.boolean(), emailFeatures: v.boolean(), guest: v.boolean() }),
  handler: async () => {
    const apple = !!process.env.APPLE_CLIENT_ID && !!process.env.APPLE_CLIENT_SECRET;
    const emailFeatures = env.requireEmailVerification;
    return { apple, emailFeatures, guest: env.guestMode };
  },
});

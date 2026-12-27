import { ConvexError, v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation } from "./_generated/server";
import {
  SESSION_MAX_AGE_MS,
  authUserValidator,
  deleteAppUser,
  getUserByAuthId,
  safeGetAuthenticatedUser,
} from "./auth";
import { deleteAuthDocs, findAuthDoc, findAuthDocs } from "./authAdapter";
import type { AuthDoc, AuthWhere } from "./authAdapter";
import {
  ACCOUNT_DELETION_GRACE_MS,
  BIO_MAX_LENGTH,
  UNVERIFIED_ACCOUNT_TTL_MS,
  UNVERIFIED_CLAIM_HOLD_MS,
} from "./constants";
import { env } from "./env";
import { authMutation, authMutationIncludingDeleted, optionalAuthQuery } from "./functions";
import { rateLimiter } from "./rateLimit";

export const getMe = optionalAuthQuery({
  args: {},
  returns: v.union(authUserValidator, v.null()),
  handler: async (ctx) => {
    return ctx.user ?? null;
  },
});

export const updateProfile = authMutation({
  args: { bio: v.optional(v.string()) },
  returns: v.id("users"),
  handler: async (ctx, args): Promise<Id<"users">> => {
    await rateLimiter.limit(ctx, "userAction", { key: ctx.user._id.toString(), throws: true });

    if (args.bio !== undefined && args.bio.length > BIO_MAX_LENGTH) {
      throw new ConvexError(`Bio must be ${BIO_MAX_LENGTH} characters or less`);
    }

    await ctx.db.patch("users", ctx.user._id, {
      bio: args.bio,
      updatedAt: Date.now(),
    });

    return ctx.user._id;
  },
});

const avatarDenied = v.object({ error: v.string(), status: v.number() });

async function avatarOwner(ctx: MutationCtx) {
  const user = await safeGetAuthenticatedUser(ctx);
  if (!user) return { denied: { error: "Sign in again to change your photo.", status: 401 } };
  if (user.deletedAt) {
    return {
      denied: {
        error: "This account is scheduled for deletion. Restore it to make changes.",
        status: 403,
      },
    };
  }
  return { user };
}

export const beginAvatarUpload = internalMutation({
  args: {},
  returns: v.union(v.null(), avatarDenied),
  handler: async (ctx) => {
    const { user, denied } = await avatarOwner(ctx);
    if (!user) return denied;
    const { ok } = await rateLimiter.limit(ctx, "avatarUpload", { key: user._id.toString() });
    if (!ok) return { error: "Too many photo changes. Try again later.", status: 429 };
    return null;
  },
});

export const attachAvatar = internalMutation({
  args: { storageId: v.id("_storage") },
  returns: v.union(v.object({ avatarUrl: v.union(v.string(), v.null()) }), avatarDenied),
  handler: async (ctx, { storageId }) => {
    const { user, denied } = await avatarOwner(ctx);
    if (!user) {
      await ctx.storage.delete(storageId);
      return denied;
    }
    const previous = user.avatar;
    await ctx.db.patch("users", user._id, { avatar: storageId, updatedAt: Date.now() });
    if (previous && previous !== storageId) await ctx.storage.delete(previous);
    return { avatarUrl: await ctx.storage.getUrl(storageId) };
  },
});

export const deleteAvatar = authMutation({
  args: {},
  returns: v.object({ success: v.boolean() }),
  handler: async (ctx) => {
    await rateLimiter.limit(ctx, "userAction", { key: ctx.user._id.toString(), throws: true });

    if (ctx.user.avatar) await ctx.storage.delete(ctx.user.avatar);

    await ctx.db.patch("users", ctx.user._id, {
      avatar: undefined,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const mergeGuestData = internalMutation({
  args: { guestAuthId: v.string(), authId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (args.guestAuthId === args.authId) return null;

    const target = await getUserByAuthId(ctx, args.authId);
    if (!target) throw new Error(`mergeGuestData: no users row for authId ${args.authId}`);
    if (target.deletedAt) return null;

    const guest = await getUserByAuthId(ctx, args.guestAuthId);
    if (!guest) return null;

    const now = Date.now();
    await ctx.db.patch("users", target._id, await mergeProfile(ctx, guest, target, now));
    return null;
  },
});

type UserDoc = Doc<"users">;

async function mergeProfile(
  ctx: MutationCtx,
  guest: UserDoc,
  target: UserDoc,
  now: number,
): Promise<{ bio?: string; avatar?: Id<"_storage">; updatedAt: number }> {
  const patch: { bio?: string; avatar?: Id<"_storage">; updatedAt: number } = { updatedAt: now };
  if (guest.bio !== undefined && target.bio === undefined) patch.bio = guest.bio;
  if (guest.avatar !== undefined && target.avatar === undefined) {
    patch.avatar = guest.avatar;
    await ctx.db.patch("users", guest._id, { avatar: undefined });
  }
  return patch;
}

export const discardGuest = authMutation({
  args: {},
  returns: v.object({ success: v.boolean() }),
  handler: async (ctx) => {
    if (!ctx.user.isAnonymous) throw new ConvexError("This is not a guest session");
    await rateLimiter.limit(ctx, "criticalAction", { key: ctx.user._id.toString(), throws: true });
    await purgeUsers(ctx, [ctx.user], {
      authUsers: [{ _id: ctx.user.authUserId, email: ctx.user.email }],
    });
    return { success: true };
  },
});

export const purgeAbandonedGuests = internalMutation({
  args: { cursor: v.optional(v.string()), cutoff: v.optional(v.number()) },
  returns: v.number(),
  handler: async (ctx, args) => {
    const now = Date.now();
    const oldEnough = args.cutoff ?? now - SESSION_MAX_AGE_MS;
    const page = await ctx.db
      .query("users")
      .withIndex("by_guestSince", (q) => q.gt("guestSince", undefined).lt("guestSince", oldEnough))
      .paginate({ numItems: HARD_DELETE_BATCH, cursor: args.cursor ?? null });

    const sessions = await docsOf(ctx, "session", page.page);
    const live = liveOwners(sessions, now);
    const abandoned = page.page.filter((guest) => !live.has(guest.authId));
    await purgeUsers(ctx, abandoned, { sessions });

    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.users.purgeAbandonedGuests, {
        cursor: page.continueCursor,
        cutoff: oldEnough,
      });
    }

    return abandoned.length;
  },
});

export const purgeUnverifiedAccounts = internalMutation({
  args: { cursor: v.optional(v.string()), cutoff: v.optional(v.number()) },
  returns: v.number(),
  handler: async (ctx, args) => {
    if (!env.requireEmailVerification) return 0;
    const now = Date.now();
    const cutoff = args.cutoff ?? now - UNVERIFIED_ACCOUNT_TTL_MS;
    const page = await ctx.db
      .query("users")
      .withIndex("by_awaitingVerification", (q) =>
        q.eq("awaitingVerification", true).lt("_creationTime", cutoff),
      )
      .paginate({ numItems: HARD_DELETE_BATCH, cursor: args.cursor ?? null });

    const authUsers = await authUsersOf(ctx, page.page);
    const verified = new Set(authUsers.filter((u) => u.emailVerified).map((u) => u._id));
    for (const user of page.page)
      if (verified.has(user.authId))
        await ctx.db.patch("users", user._id, { awaitingVerification: undefined });
    const purged = await purgeUnprovenClaims(ctx, page.page, authUsers, now);

    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.users.purgeUnverifiedAccounts, {
        cursor: page.continueCursor,
        cutoff,
      });
    }

    return purged;
  },
});

export const releaseUnverifiedClaim = internalMutation({
  args: { email: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { email }) => {
    const authUser = await findAuthDoc(ctx, "user", [{ field: "email", value: email }]);
    if (!authUser) return false;
    const now = Date.now();
    const appUser = await getUserByAuthId(ctx, authUser._id);
    if (!appUser || now - appUser.createdAt < UNVERIFIED_CLAIM_HOLD_MS) return false;
    return (await purgeUnprovenClaims(ctx, [appUser], [authUser], now)) === 1;
  },
});

type AuthUserKey = Pick<AuthDoc<"user">, "_id" | "email">;
type Known = {
  authUsers?: AuthUserKey[];
  accounts?: AuthDoc<"account">[];
  sessions?: AuthDoc<"session">[];
};

async function authUsersOf(ctx: MutationCtx, users: UserDoc[]) {
  if (users.length === 0) return [];
  return await findAuthDocs(ctx, "user", [
    { field: "_id", operator: "in", value: users.map((user) => user.authId) },
  ]);
}

async function docsOf<M extends "session" | "account">(
  ctx: MutationCtx,
  model: M,
  users: UserDoc[],
) {
  if (users.length === 0) return [];
  const where = [{ field: "userId", operator: "in", value: users.map((user) => user.authId) }];
  return await findAuthDocs(ctx, model, where as AuthWhere<M>);
}

function liveOwners(sessions: AuthDoc<"session">[], now: number): Set<string> {
  return new Set(sessions.filter((s) => s.expiresAt > now).map((s) => s.userId));
}

async function purgeUnprovenClaims(
  ctx: MutationCtx,
  users: UserDoc[],
  authUsers: AuthDoc<"user">[],
  now: number,
): Promise<number> {
  const unverified = new Set(authUsers.filter((u) => !u.emailVerified).map((u) => u._id));
  const claims = users.filter(
    (user) =>
      user.awaitingVerification &&
      user.guestSince === undefined &&
      user.deletedAt === undefined &&
      unverified.has(user.authId),
  );
  const [accounts, sessions] = await Promise.all([
    docsOf(ctx, "account", claims),
    docsOf(ctx, "session", claims),
  ]);
  const proven = liveOwners(sessions, now);
  for (const account of accounts)
    if (account.providerId !== "credential") proven.add(account.userId);
  const unproven = claims.filter((user) => !proven.has(user.authId));
  await purgeUsers(ctx, unproven, { authUsers, accounts, sessions });
  return unproven.length;
}

const HARD_DELETE_BATCH = 50;

export const deleteAccount = authMutationIncludingDeleted({
  args: {},
  returns: v.object({ success: v.boolean(), deletedAt: v.number() }),
  handler: async (ctx) => {
    if (ctx.user.isAnonymous) throw new ConvexError("Guest sessions are discarded, not deleted");
    await rateLimiter.limit(ctx, "criticalAction", { key: ctx.user._id.toString(), throws: true });
    const now = Date.now();

    if (ctx.user.deletedAt) {
      return { success: true, deletedAt: ctx.user.deletedAt };
    }

    await deleteAuthDocs(ctx, "session", [{ field: "userId", value: ctx.user.authUserId }]);

    await ctx.db.patch("users", ctx.user._id, { deletedAt: now, updatedAt: now });

    return { success: true, deletedAt: now };
  },
});

export const restoreAccount = authMutationIncludingDeleted({
  args: {},
  returns: v.object({ success: v.boolean() }),
  handler: async (ctx) => {
    await rateLimiter.limit(ctx, "criticalAction", { key: ctx.user._id.toString(), throws: true });

    if (ctx.user.deletedAt) {
      await ctx.db.patch("users", ctx.user._id, { deletedAt: undefined, updatedAt: Date.now() });
    }

    return { success: true };
  },
});

export const hardDeleteExpired = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const cutoff = Date.now() - ACCOUNT_DELETION_GRACE_MS;
    const expired = await ctx.db
      .query("users")
      .withIndex("by_deletedAt", (q) => q.gt("deletedAt", undefined).lt("deletedAt", cutoff))
      .take(HARD_DELETE_BATCH);

    await purgeUsers(ctx, expired);

    if (expired.length === HARD_DELETE_BATCH) {
      await ctx.scheduler.runAfter(0, internal.users.hardDeleteExpired, {});
    }

    return expired.length;
  },
});

const OTP_TYPES = ["sign-in", "email-verification", "forget-password"];

async function purgeUsers(ctx: MutationCtx, users: UserDoc[], known: Known = {}): Promise<void> {
  if (users.length === 0) return;
  const ids = users.map((user) => user.authId);
  const doomed = new Set(ids);
  const [authUsers, allAccounts] = await Promise.all([
    known.authUsers ?? authUsersOf(ctx, users),
    known.accounts ?? docsOf(ctx, "account", users),
  ]);
  const accounts = allAccounts.filter((account) => doomed.has(account.userId));

  for (const { providerId, refreshToken } of accounts) {
    if (providerId === "apple" && refreshToken) {
      await ctx.scheduler.runAfter(0, internal.apple.revokeRefreshToken, { refreshToken });
    }
  }

  if (known.sessions?.some((session) => doomed.has(session.userId)) ?? true) {
    await deleteAuthDocs(ctx, "session", [{ field: "userId", operator: "in", value: ids }]);
  }
  if (accounts.length > 0) {
    await deleteAuthDocs(ctx, "account", [{ field: "userId", operator: "in", value: ids }]);
  }
  if (users.some((user) => user.guestSince === undefined)) {
    await deleteAuthDocs(ctx, "twoFactor", [{ field: "userId", operator: "in", value: ids }]);
    await deleteAuthDocs(ctx, "passkey", [{ field: "userId", operator: "in", value: ids }]);
  }
  const codes = authUsers
    .filter((authUser) => doomed.has(authUser._id) && authUser.email)
    .flatMap(({ email }) => OTP_TYPES.map((type) => `${type}-otp-${email}`));
  if (codes.length > 0) {
    await deleteAuthDocs(ctx, "verification", [
      { field: "identifier", operator: "in", value: codes },
    ]);
  }
  await deleteAuthDocs(ctx, "user", [{ field: "_id", operator: "in", value: ids }]);

  for (const user of users) await deleteAppUser(ctx, user);
}

import type { FunctionArgs } from "convex/server";
import { ConvexError, v } from "convex/values";

import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation } from "./_generated/server";
import {
  SESSION_MAX_AGE_MS,
  authUserValidator,
  getUserByAuthId,
  purgeAppUser,
  safeGetAuthenticatedUser,
} from "./auth";
import {
  ACCOUNT_DELETION_GRACE_MS,
  BIO_MAX_LENGTH,
  UNVERIFIED_ACCOUNT_TTL_MS,
  UNVERIFIED_CLAIM_HOLD_MS,
  UNVERIFIED_SWEEP_WINDOW_MS,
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
    await purgeUser(ctx, ctx.user.authUserId);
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

    let purged = 0;
    for (const guest of page.page) {
      if (await hasLiveSession(ctx, guest.authId, now)) continue;
      await purgeUser(ctx, guest.authId);
      purged++;
    }

    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.users.purgeAbandonedGuests, {
        cursor: page.continueCursor,
        cutoff: oldEnough,
      });
    }

    return purged;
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
      .withIndex("by_creation_time", (q) =>
        q.gt("_creationTime", cutoff - UNVERIFIED_SWEEP_WINDOW_MS).lt("_creationTime", cutoff),
      )
      .paginate({ numItems: HARD_DELETE_BATCH, cursor: args.cursor ?? null });

    let purged = 0;
    for (const user of page.page) {
      if (!(await isUnprovenClaim(ctx, user.authId, now))) continue;
      await purgeUser(ctx, user.authId);
      purged++;
    }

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
    const authUser = (await ctx.runQuery(components.betterAuth.adapter.findOne, {
      model: "user",
      where: [{ field: "email", value: email }],
    })) as { _id: string } | null;
    if (!authUser) return false;
    const now = Date.now();
    const appUser = await getUserByAuthId(ctx, authUser._id);
    if (appUser && now - appUser.createdAt < UNVERIFIED_CLAIM_HOLD_MS) return false;
    if (!(await isUnprovenClaim(ctx, authUser._id, now))) return false;

    await purgeUser(ctx, authUser._id);
    return true;
  },
});

async function isUnprovenClaim(ctx: MutationCtx, authId: string, now: number): Promise<boolean> {
  const appUser = await getUserByAuthId(ctx, authId);
  if (!appUser?.awaitingVerification) return false;
  if (appUser.guestSince !== undefined || appUser.deletedAt !== undefined) return false;
  const authUser = (await ctx.runQuery(components.betterAuth.adapter.findOne, {
    model: "user",
    where: [{ field: "_id", value: authId }],
  })) as { emailVerified?: boolean } | null;
  if (!authUser || authUser.emailVerified) return false;
  const accounts = (await ctx.runQuery(components.betterAuth.adapter.findMany, {
    model: "account",
    where: [{ field: "userId", value: authId }],
    paginationOpts: { numItems: 100, cursor: null },
  })) as { page: { providerId: string }[] };
  if (accounts.page.some((account) => account.providerId !== "credential")) return false;
  return !(await hasLiveSession(ctx, authId, now));
}

async function hasLiveSession(ctx: MutationCtx, authUserId: string, now: number) {
  const sessions = (await ctx.runQuery(components.betterAuth.adapter.findMany, {
    model: "session",
    where: [{ field: "userId", value: authUserId }],
    paginationOpts: { numItems: 100, cursor: null },
  })) as { page: { expiresAt: number }[] };
  return sessions.page.some((s) => s.expiresAt > now);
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

    await deleteAllWhere(ctx, {
      model: "session",
      where: [{ field: "userId", value: ctx.user.authUserId }],
    });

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

    for (const user of expired) await purgeUser(ctx, user.authId);

    if (expired.length === HARD_DELETE_BATCH) {
      await ctx.scheduler.runAfter(0, internal.users.hardDeleteExpired, {});
    }

    return expired.length;
  },
});

async function purgeUser(ctx: MutationCtx, authUserId: string): Promise<void> {
  const authUser = (await ctx.runQuery(components.betterAuth.adapter.findOne, {
    model: "user",
    where: [{ field: "_id", value: authUserId }],
  })) as { email?: string } | null;

  const appleAccounts = (await ctx.runQuery(components.betterAuth.adapter.findMany, {
    model: "account",
    where: [
      { field: "userId", value: authUserId },
      { field: "providerId", value: "apple", connector: "AND" },
    ],
    paginationOpts: { numItems: 100, cursor: null },
  })) as { page: Record<string, unknown>[] };
  for (const account of appleAccounts.page) {
    const token = account.refreshToken;
    if (typeof token === "string" && token.length > 0) {
      await ctx.scheduler.runAfter(0, internal.apple.revokeRefreshToken, {
        refreshToken: token,
      });
    }
  }

  for (const model of ["session", "account"] as const) {
    await deleteAllWhere(ctx, { model, where: [{ field: "userId", value: authUserId }] });
  }
  if (authUser?.email) {
    for (const type of ["sign-in", "email-verification", "forget-password"]) {
      await deleteAllWhere(ctx, {
        model: "verification",
        where: [{ field: "identifier", value: `${type}-otp-${authUser.email}` }],
      });
    }
  }

  await ctx.runMutation(components.betterAuth.adapter.deleteOne, {
    input: { model: "user", where: [{ field: "_id", value: authUserId }] },
  });

  await purgeAppUser(ctx, authUserId);
}

type DeleteManyInput = FunctionArgs<typeof components.betterAuth.adapter.deleteMany>["input"];

const deleteAllWhere = async (ctx: MutationCtx, input: DeleteManyInput) => {
  let cursor: string | null = null;
  let isDone = false;
  while (!isDone) {
    const result = (await ctx.runMutation(components.betterAuth.adapter.deleteMany, {
      input,
      paginationOpts: { numItems: 100, cursor },
    })) as { isDone: boolean; continueCursor: string };
    isDone = result.isDone;
    cursor = result.continueCursor;
  }
};

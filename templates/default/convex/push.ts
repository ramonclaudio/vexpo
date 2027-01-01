import { PushNotifications } from "@convex-dev/expo-push-notifications";
import { ConvexError, v } from "convex/values";

import { components } from "./_generated/api";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation } from "./_generated/server";
import { findAuthDoc, findAuthDocs } from "./authAdapter";
import { PUSH_CHANNEL, deviceLabel } from "./constants";
import { env } from "./env";
import { authMutation, optionalAuthQuery } from "./functions";
import { rateLimiter } from "./rateLimit";

const push = new PushNotifications<string>(components.pushNotifications);

const PUSH_TOKEN_FORMAT = /^Expo(nent)?PushToken\[[^\]]+\]$/;
const REPLACED_SESSION_AGE_MS = 5000;

async function currentSessionId(ctx: QueryCtx | MutationCtx): Promise<string> {
  const identity = await ctx.auth.getUserIdentity();
  return identity!.sessionId as string;
}

async function hasToken(ctx: QueryCtx | MutationCtx, sessionId: string): Promise<boolean> {
  return (await push.getStatusForUser(ctx, { userId: sessionId })).hasToken;
}

async function forget(ctx: MutationCtx, sessionId: string): Promise<void> {
  if (!(await hasToken(ctx, sessionId))) return;
  await push.deleteNotificationsForUser(ctx, { userId: sessionId });
  await push.removeToken(ctx, { userId: sessionId });
}

export const hasDevice = optionalAuthQuery({
  args: {},
  returns: v.union(v.boolean(), v.null()),
  handler: async (ctx) => (ctx.user ? await hasToken(ctx, await currentSessionId(ctx)) : null),
});

export const saveDevice = authMutation({
  args: { token: v.string() },
  returns: v.null(),
  handler: async (ctx, { token }) => {
    if (!env.pushNotifications) return null;
    if (!PUSH_TOKEN_FORMAT.test(token)) throw new ConvexError("That isn't an Expo push token");
    await rateLimiter.limit(ctx, "userAction", { key: ctx.user._id.toString(), throws: true });
    await push.recordToken(ctx, { userId: await currentSessionId(ctx), pushToken: token });
    return null;
  },
});

export const removeDevice = authMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await forget(ctx, await currentSessionId(ctx));
    return null;
  },
});

export const sessionEnded = internalMutation({
  args: { sessionId: v.string() },
  returns: v.null(),
  handler: async (ctx, { sessionId }) => {
    await forget(ctx, sessionId);
    return null;
  },
});

export const announceSignIn = internalMutation({
  args: { sessionId: v.string() },
  returns: v.null(),
  handler: async (ctx, { sessionId }) => {
    const session = await findAuthDoc(ctx, "session", [{ field: "_id", value: sessionId }]);
    if (!session || session._creationTime - session.createdAt > REPLACED_SESSION_AGE_MS)
      return null;
    const sessions = await findAuthDocs(ctx, "session", [
      { field: "userId", value: session.userId },
    ]);
    const now = Date.now();
    for (const other of sessions) {
      if (other._id === sessionId || other.expiresAt <= now) continue;
      if (!(await hasToken(ctx, other._id))) continue;
      await push.sendPushNotification(ctx, {
        userId: other._id,
        notification: {
          title: "New sign-in",
          body: `${deviceLabel(session.userAgent)} just signed in to your account. If it wasn't you, sign it out in Sessions.`,
          data: { url: "/sessions" },
          sound: "default",
          priority: "high",
          channelId: PUSH_CHANNEL,
        },
      });
    }
    return null;
  },
});

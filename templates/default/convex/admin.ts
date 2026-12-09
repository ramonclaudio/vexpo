import { v } from "convex/values";

import { components, internal } from "./_generated/api";
import { internalAction, internalMutation } from "./_generated/server";
import { createAuth, getUserByAuthId } from "./auth";

export const cancelPendingDeletion = internalMutation({
  args: { authId: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { authId }) => {
    const user = await getUserByAuthId(ctx, authId);
    if (!user?.deletedAt) return false;
    await ctx.db.patch("users", user._id, { deletedAt: undefined, updatedAt: Date.now() });
    return true;
  },
});

export const createReviewAccount = internalAction({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    username: v.optional(v.string()),
    reset: v.optional(v.boolean()),
  },
  returns: v.object({
    userId: v.string(),
    email: v.string(),
    created: v.boolean(),
    verified: v.boolean(),
    passwordReset: v.boolean(),
    deletionCanceled: v.boolean(),
    name: v.string(),
  }),
  handler: async (
    ctx,
    { email: rawEmail, password, name, username, reset },
  ): Promise<{
    userId: string;
    email: string;
    created: boolean;
    verified: boolean;
    passwordReset: boolean;
    deletionCanceled: boolean;
    name: string;
  }> => {
    const email = rawEmail.trim().toLowerCase();
    const auth = createAuth(ctx);

    type User = { _id?: string; id?: string; email: string; emailVerified: boolean };

    const lookup = async (): Promise<User | null> =>
      (await ctx.runQuery(components.betterAuth.adapter.findOne, {
        model: "user",
        where: [{ field: "email", value: email }],
      })) as User | null;

    let user = await lookup();
    let created = false;

    if (!user) {
      const body: Record<string, string> = { email, password, name };
      if (username) body.username = username;
      await auth.api.signUpEmail({
        body: body as { email: string; password: string; name: string },
        asResponse: false,
      });
      user = await lookup();
      if (!user) throw new Error("user not found after signUpEmail");
      created = true;
    }

    const docId = user._id ?? user.id;
    if (!docId) throw new Error("user document is missing both _id and id");

    await ctx.runMutation(components.betterAuth.adapter.updateOne, {
      input: {
        model: "user",
        where: [{ field: "_id", value: docId }],
        update: { emailVerified: true },
      },
    });

    let passwordReset = false;
    if (!created && reset) {
      const hash = await (await auth.$context).password.hash(password);
      const updated = await ctx.runMutation(components.betterAuth.adapter.updateOne, {
        input: {
          model: "account",
          where: [
            { field: "userId", value: docId },
            { field: "providerId", value: "credential" },
          ],
          update: { password: hash },
        },
      });
      passwordReset = !!updated;
    }

    const deletionCanceled = reset
      ? await ctx.runMutation(internal.admin.cancelPendingDeletion, { authId: docId })
      : false;

    return {
      userId: docId,
      email,
      created,
      verified: true,
      passwordReset,
      deletionCanceled,
      name,
    };
  },
});

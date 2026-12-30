import { v } from "convex/values";

import { internal } from "./_generated/api";
import { internalAction, internalMutation } from "./_generated/server";
import { createAuth, getUserByAuthId } from "./auth";
import { findAuthDoc, updateAuthDoc } from "./authAdapter";
import { scheduleDeletion } from "./users";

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

export const deleteAccount = internalMutation({
  args: { email: v.string() },
  returns: v.object({ deletedAt: v.number() }),
  handler: async (ctx, { email }) => {
    const authUser = await findAuthDoc(ctx, "user", [
      { field: "email", value: email.trim().toLowerCase() },
    ]);
    const user = authUser && (await getUserByAuthId(ctx, authUser._id));
    if (!user) throw new Error("There's no account with that email");
    return { deletedAt: await scheduleDeletion(ctx, user) };
  },
});

const reviewAccountValidator = v.object({
  userId: v.string(),
  email: v.string(),
  created: v.boolean(),
  verified: v.boolean(),
  passwordReset: v.boolean(),
  deletionCanceled: v.boolean(),
  name: v.string(),
});

export const createReviewAccount = internalAction({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    username: v.optional(v.string()),
    reset: v.optional(v.boolean()),
  },
  returns: reviewAccountValidator,
  handler: async (
    ctx,
    { email: rawEmail, password, name, username, reset },
  ): Promise<typeof reviewAccountValidator.type> => {
    const email = rawEmail.trim().toLowerCase();
    const auth = createAuth(ctx);

    const lookup = () => findAuthDoc(ctx, "user", [{ field: "email", value: email }]);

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

    const docId = user._id;

    await updateAuthDoc(ctx, "user", [{ field: "_id", value: docId }], { emailVerified: true });

    let passwordReset = false;
    if (!created && reset) {
      const hash = await (await auth.$context).password.hash(password);
      const updated = await updateAuthDoc(
        ctx,
        "account",
        [
          { field: "userId", value: docId },
          { field: "providerId", value: "credential" },
        ],
        { password: hash },
      );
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

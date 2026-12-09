import { customCtx, customMutation, customQuery } from "convex-helpers/server/customFunctions";
import { ConvexError } from "convex/values";

import { mutation, query } from "./_generated/server";
import { requireAuthenticatedUser, safeGetAuthenticatedUser } from "./auth";
import type { AuthUser } from "./auth";

export type { AuthUser };

export const optionalAuthQuery = customQuery(
  query,
  customCtx(async (ctx) => ({
    user: await safeGetAuthenticatedUser(ctx),
  })),
);

export const authMutation = customMutation(
  mutation,
  customCtx(async (ctx) => {
    const user = await requireAuthenticatedUser(ctx);
    if (user.deletedAt) {
      throw new ConvexError("This account is scheduled for deletion. Restore it to make changes.");
    }
    return { user };
  }),
);

export const authMutationIncludingDeleted = customMutation(
  mutation,
  customCtx(async (ctx) => ({
    user: await requireAuthenticatedUser(ctx),
  })),
);

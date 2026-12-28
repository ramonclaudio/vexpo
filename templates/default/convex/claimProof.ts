import type { createAuthMiddleware } from "better-auth/api";

import { deleteAuthDocs, updateAuthDoc } from "./authAdapter";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./constants";

export type HookCtx = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

export type ClaimProof = { context: HookCtx["context"]; password: string | undefined };

export function isAcceptablePassword(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH;
}

export function claimProof(hookCtx: HookCtx): ClaimProof | undefined {
  if (hookCtx.path !== "/email-otp/verify-email") return undefined;
  const body: unknown = hookCtx.body;
  const password = body && typeof body === "object" ? (body as { password?: unknown }).password : "";
  return {
    context: hookCtx.context,
    password: typeof password === "string" && password ? password : undefined,
  };
}

export async function settleUnprovenPassword(
  { context, password }: ClaimProof,
  user: { id: string; emailVerified: boolean },
): Promise<{ knewPassword: boolean }> {
  if (user.emailVerified) return { knewPassword: false };
  const account = await context.internalAdapter.findCredentialAccount(user.id);
  if (!account?.password) return { knewPassword: false };
  if (password && (await context.password.verify({ hash: account.password, password }))) {
    return { knewPassword: true };
  }
  if (password && isAcceptablePassword(password)) {
    await context.internalAdapter.updatePassword(user.id, await context.password.hash(password));
  } else {
    await context.internalAdapter.deleteAccount(account.id);
  }
  await context.internalAdapter.deleteUserSessions(user.id);
  return { knewPassword: false };
}

export async function removeUnprovenSignInMethods(
  ctx: Parameters<typeof deleteAuthDocs>[0],
  userId: string,
): Promise<void> {
  await deleteAuthDocs(ctx, "twoFactor", [{ field: "userId", value: userId }]);
  await deleteAuthDocs(ctx, "passkey", [{ field: "userId", value: userId }]);
  await updateAuthDoc(ctx, "user", [{ field: "_id", value: userId }], { twoFactorEnabled: false });
}

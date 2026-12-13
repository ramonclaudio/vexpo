import type { createAuthMiddleware } from "better-auth/api";

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./constants";

type HookCtx = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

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
): Promise<void> {
  if (user.emailVerified) return;
  const account = await context.internalAdapter.findCredentialAccount(user.id);
  if (!account?.password) return;
  if (password && (await context.password.verify({ hash: account.password, password }))) return;
  if (password && isAcceptablePassword(password)) {
    await context.internalAdapter.updatePassword(user.id, await context.password.hash(password));
  } else {
    await context.internalAdapter.deleteAccount(account.id);
  }
  await context.internalAdapter.deleteUserSessions(user.id);
}

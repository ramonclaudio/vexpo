import { Observe } from "expo-observe";

import { createStorage, isOneOf } from "@/lib/storage";

const AUTH_METHODS = ["email", "username", "otp", "apple", "passkey"] as const;
export type AuthMethod = (typeof AUTH_METHODS)[number];

export const lastSignIn = createStorage<AuthMethod | null>(
  "auth.lastSignIn",
  null,
  isOneOf(...AUTH_METHODS),
);

export function logSignIn(method: AuthMethod, wasGuest: boolean): void {
  lastSignIn.set(method);
  Observe.logEvent("sign_in.completed", { attributes: { method } });
  if (wasGuest) Observe.logEvent("guest.upgraded", { attributes: { method } });
}

export function logSignUp(method: AuthMethod, wasGuest: boolean): void {
  lastSignIn.set(method);
  Observe.logEvent("sign_up.completed", { attributes: { method } });
  if (wasGuest) Observe.logEvent("guest.upgraded", { attributes: { method } });
}

export function logAccountDeleted(): void {
  Observe.logEvent("account.deleted");
}

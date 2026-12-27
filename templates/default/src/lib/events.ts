import { Observe } from "expo-observe";

import { createStorage, isOneOf } from "@/lib/storage";

export type AuthMethod = "email" | "username" | "otp" | "apple" | "passkey";

export const lastSignIn = createStorage<AuthMethod | null>(
  "auth.lastSignIn",
  null,
  isOneOf("email", "username", "otp", "apple", "passkey"),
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

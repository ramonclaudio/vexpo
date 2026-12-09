import { Observe } from "expo-observe";

export type AuthMethod = "email" | "username" | "otp" | "apple";

export function logSignIn(method: AuthMethod, wasGuest: boolean): void {
  Observe.logEvent("sign_in.completed", { attributes: { method } });
  if (wasGuest) Observe.logEvent("guest.upgraded", { attributes: { method } });
}

export function logSignUp(method: AuthMethod, wasGuest: boolean): void {
  Observe.logEvent("sign_up.completed", { attributes: { method } });
  if (wasGuest) Observe.logEvent("guest.upgraded", { attributes: { method } });
}

export function logAccountDeleted(): void {
  Observe.logEvent("account.deleted");
}

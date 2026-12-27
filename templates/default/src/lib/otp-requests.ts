import { OTP_EXPIRY_MINUTES } from "@/convex/constants";

import { createStorage } from "./storage";

export type OtpRequestType = "sign-in" | "email-verification" | "forget-password";

const TTL_MS = OTP_EXPIRY_MINUTES * 60 * 1000;

function isRequestRecord(value: unknown): value is Record<string, number> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((at) => typeof at === "number")
  );
}

const requests = createStorage<Record<string, number>>("otp_requests", {}, isRequestRecord);

function requestKey(email: string, type: OtpRequestType): string {
  return `${type}:${email.trim().toLowerCase()}`;
}

function isLive(at: number | undefined): at is number {
  if (at === undefined) return false;
  const age = Date.now() - at;
  return age >= 0 && age < TTL_MS;
}

export function recordOtpRequest(email: string, type: OtpRequestType): void {
  const live = Object.entries(requests.get()).filter(([, at]) => isLive(at));
  requests.set({ ...Object.fromEntries(live), [requestKey(email, type)]: Date.now() });
}

export function wasOtpRequested(email: string, type: OtpRequestType): boolean {
  return isLive(requests.get()[requestKey(email, type)]);
}

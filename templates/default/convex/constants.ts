export const GUEST_NAME = "Guest";

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;
export const OTP_EXPIRY_MINUTES = 5;
export const BIO_MAX_LENGTH = 500;
export const ACCOUNT_DELETION_GRACE_MS = 30 * 24 * 60 * 60 * 1000;
export const UNVERIFIED_ACCOUNT_TTL_MS = 24 * 60 * 60 * 1000;
export const UNVERIFIED_CLAIM_HOLD_MS = 5 * 60 * 1000;
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
export const AVATAR_CONTENT_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/heif",
  "image/webp",
];

export const APP_LINK_PATHS = [
  "/",
  "/welcome",
  "/settings",
  "/help",
  "/privacy",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
] as const;

export type AppLinkPath = (typeof APP_LINK_PATHS)[number];

export const OTP_REQUEST_TYPES = ["sign-in", "email-verification", "forget-password"] as const;
export type OtpRequestType = (typeof OTP_REQUEST_TYPES)[number];

export const USERNAME_FORMAT_REGEX = /^[a-zA-Z0-9_.]+$/;

const RESERVED_USERNAMES = [
  "admin",
  "administrator",
  "root",
  "system",
  "moderator",
  "mod",
  "support",
  "help",
  "info",
  "contact",
  "api",
  "www",
  "mail",
  "email",
  "test",
  "null",
  "undefined",
] as const;

export function isReservedUsername(username: string): boolean {
  return (RESERVED_USERNAMES as readonly string[]).includes(username.toLowerCase());
}

export function isValidUsernameFormat(username: string): boolean {
  return (
    username.length >= USERNAME_MIN_LENGTH &&
    username.length <= USERNAME_MAX_LENGTH &&
    USERNAME_FORMAT_REGEX.test(username)
  );
}

export const CLIENT_IP_HEADER = "x-vexpo-client-ip";

export const PUSH_CHANNEL = "account";

const DEVICES: [RegExp, string][] = [
  [/CFNetwork|Darwin|iPhone/i, "iPhone"],
  [/iPad/i, "iPad"],
  [/Mac/i, "Mac"],
  [/Android|okhttp/i, "Android"],
  [/Windows/i, "Windows"],
  [/Linux/i, "Linux"],
];

export function deviceLabel(userAgent?: string | null): string {
  if (!userAgent) return "Unknown device";
  return DEVICES.find(([re]) => re.test(userAgent))?.[1] ?? userAgent.slice(0, 40);
}

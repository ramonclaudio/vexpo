import { UNEXPECTED_ERROR } from "@/lib/form-result";

const MESSAGES: Record<string, string> = {
  INVALID_CODE: "That code isn't right. Check it and try again.",
  INVALID_BACKUP_CODE: "That backup code isn't right, or it was already used.",
  INVALID_TWO_FACTOR_COOKIE: "This sign-in timed out. Go back and sign in again.",
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: "Too many wrong codes. Go back and sign in again.",
  INVALID_PASSWORD: "That password isn't right.",
};

export function twoFactorError(error: { code?: string; status?: number; message?: string }): string {
  if (error.status === 429) return "Too many tries. Wait a minute and try again.";
  return (error.code && MESSAGES[error.code]) || error.message || UNEXPECTED_ERROR;
}

export function setupKey(totpURI: string): string {
  return /[?&]secret=([^&]+)/.exec(totpURI)?.[1] ?? "";
}

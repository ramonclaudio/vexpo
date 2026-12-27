const MESSAGES: Record<string, string> = {
  AUTH_CANCELLED: "That passkey didn't work. Try again, or sign in another way.",
  PASSKEY_NOT_FOUND: "That passkey was removed from your account. Sign in another way.",
  SESSION_NOT_FRESH: "For your security, sign out and back in, then add a passkey.",
  ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED: "This device already has a passkey for your account.",
};

export function passkeyError(error: { code?: string; status?: number }): string | null {
  if (error.code === "ERROR_CEREMONY_ABORTED") return null;
  if (error.status === 429) return "Too many tries. Wait a minute and try again.";
  return (error.code && MESSAGES[error.code]) || "Couldn't use a passkey. Please try again.";
}

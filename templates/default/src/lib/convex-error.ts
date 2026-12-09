import { ConvexError } from "convex/values";

const GENERIC_ERROR = "Something went wrong. Please try again.";

export function formatError(err: unknown): string {
  if (!(err instanceof ConvexError)) return GENERIC_ERROR;
  const data = err.data as unknown;
  if (typeof data === "string" && data.length > 0) return data;
  if (typeof data === "object" && data !== null && "kind" in data && data.kind === "RateLimited") {
    return "Too many tries. Wait a minute and try again.";
  }
  if (typeof data === "object" && data !== null && "message" in data) {
    const msg = (data as { message?: unknown }).message;
    if (typeof msg === "string" && msg.length > 0) return msg;
  }
  return GENERIC_ERROR;
}

import { register as betterAuth } from "@convex-dev/better-auth/test";
import { register as rateLimiter } from "@convex-dev/rate-limiter/test";
import { register as resend } from "@convex-dev/resend/test";
import { convexTest } from "convex-test";

import schema from "@/convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");

export const SITE = "https://example.convex.site";

export function backend() {
  const t = convexTest(schema, modules);
  betterAuth(t);
  rateLimiter(t);
  resend(t);
  return t;
}

export type Backend = ReturnType<typeof backend>;

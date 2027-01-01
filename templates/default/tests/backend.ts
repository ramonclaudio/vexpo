import { register as pushNotifications } from "@convex-dev/expo-push-notifications/test";
import { register as rateLimiter } from "@convex-dev/rate-limiter/test";
import { register as resend } from "@convex-dev/resend/test";
import { convexTest } from "convex-test";

import betterAuthSchema from "@/convex/betterAuth/schema";
import schema from "@/convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const betterAuthModules = import.meta.glob("../convex/betterAuth/**/*.ts");

export const SITE = "https://example.convex.site";

export function backend() {
  const t = convexTest(schema, modules);
  t.registerComponent("betterAuth", betterAuthSchema, betterAuthModules);
  rateLimiter(t);
  resend(t);
  pushNotifications(t);
  rateLimiter(t, "pushNotifications/rateLimiter");
  return t;
}

export type Backend = ReturnType<typeof backend>;

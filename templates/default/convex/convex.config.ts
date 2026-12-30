import { defineApp } from "convex/server";
import { v } from "convex/values";
import pushNotifications from "@convex-dev/expo-push-notifications/convex.config";
import resend from "@convex-dev/resend/convex.config";
import rateLimiter from "@convex-dev/rate-limiter/convex.config";

import betterAuth from "./betterAuth/convex.config";

const app = defineApp({ env: { EXPO_ACCESS_TOKEN: v.optional(v.string()) } });
app.use(betterAuth);
app.use(resend);
app.use(rateLimiter);
app.use(pushNotifications, { env: { EXPO_ACCESS_TOKEN: app.env.EXPO_ACCESS_TOKEN } });

export default app;

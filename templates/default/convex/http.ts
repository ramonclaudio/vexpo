import { httpRouter } from "convex/server";

import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { authComponent, createAuth } from "./auth";
import { AVATAR_CONTENT_TYPES, MAX_AVATAR_BYTES } from "./constants";
import { resend } from "./email";

const http = httpRouter();

authComponent.registerRoutesLazy(http, createAuth);

const APP_LINK_PATHS = [
  "/",
  "/welcome",
  "/settings",
  "/help",
  "/privacy",
  "/linked",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
];

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const TOO_LARGE = "That photo is too large. Please pick one under 5 MB.";

http.route({
  path: "/avatar",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const type = (req.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    if (!AVATAR_CONTENT_TYPES.includes(type)) {
      return json(400, { error: "That file isn't a supported photo. Pick a JPEG, PNG, HEIC or WebP." });
    }
    if (Number(req.headers.get("content-length") ?? 0) > MAX_AVATAR_BYTES) {
      return json(413, { error: TOO_LARGE });
    }

    const denied = await ctx.runMutation(internal.users.beginAvatarUpload, {});
    if (denied) return json(denied.status, { error: denied.error });

    const bytes = await req.arrayBuffer();
    if (bytes.byteLength === 0) return json(400, { error: "That photo is empty. Pick another one." });
    if (bytes.byteLength > MAX_AVATAR_BYTES) return json(413, { error: TOO_LARGE });

    const storageId = await ctx.storage.store(new Blob([bytes], { type }));
    const result = await ctx.runMutation(internal.users.attachAvatar, { storageId }).catch(async (error: unknown) => {
      await ctx.storage.delete(storageId);
      throw error;
    });
    if ("error" in result) return json(result.status, { error: result.error });
    return json(200, result);
  }),
});

http.route({
  path: "/resend-webhook",
  method: "POST",
  handler: httpAction((ctx, req) => resend.handleResendEventWebhook(ctx, req)),
});

http.route({
  path: "/.well-known/apple-app-site-association",
  method: "GET",
  handler: httpAction(async () => {
    const teamId = process.env.APPLE_TEAM_ID;
    const bundleId = process.env.APP_BUNDLE_ID;
    if (!teamId || !bundleId) {
      return new Response(
        JSON.stringify({ error: "APPLE_TEAM_ID and APP_BUNDLE_ID must be set" }),
        {
          status: 503,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
    return new Response(
      JSON.stringify({ applinks: { details: [{ appID: `${teamId}.${bundleId}`, paths: APP_LINK_PATHS }] } }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" },
      },
    );
  }),
});

export default http;

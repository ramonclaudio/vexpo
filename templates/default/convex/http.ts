import { httpRouter } from "convex/server";

import { internal } from "./_generated/api";
import { httpAction, type ActionCtx } from "./_generated/server";
import { authComponent, createAuth } from "./auth";
import { APP_LINK_PATHS, AVATAR_CONTENT_TYPES, CLIENT_IP_HEADER, MAX_AVATAR_BYTES } from "./constants";
import { resend } from "./email";
import { env } from "./env";

const http = httpRouter();

authComponent.registerRoutesLazy(http, (ctx) => {
  const auth = createAuth(ctx);
  return {
    ...auth,
    handler: async (req: Request) => {
      const { ip } = await (ctx as unknown as ActionCtx).meta.getRequestMetadata();
      const headers = new Headers(req.headers);
      headers.delete(CLIENT_IP_HEADER);
      if (ip) headers.set(CLIENT_IP_HEADER, ip);
      return auth.handler(new Request(req, { headers }));
    },
  };
});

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

const openInAppPage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${env.appName}</title></head><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:480px;margin:0 auto;padding:32px;color:#111"><h1 style="font-size:20px;margin:0 0 16px">Open ${env.appName} on your phone</h1><p style="margin:0">This link only works on a phone that has the app. If you got it in an email, you can also open the app yourself and type the code.</p></body></html>`;

for (const path of APP_LINK_PATHS) {
  http.route({
    path,
    method: "GET",
    handler: httpAction(
      async () =>
        new Response(openInAppPage, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
          },
        }),
    ),
  });
}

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
      JSON.stringify({
        applinks: { details: [{ appID: `${teamId}.${bundleId}`, paths: APP_LINK_PATHS }] },
        webcredentials: { apps: [`${teamId}.${bundleId}`] },
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" },
      },
    );
  }),
});

http.route({
  path: "/.well-known/assetlinks.json",
  method: "GET",
  handler: httpAction(async () => {
    const { package: packageName, certificates } = env.android;
    if (!packageName || certificates.length === 0) {
      return json(503, { error: "ANDROID_PACKAGE and ANDROID_SHA256_FINGERPRINTS must be set" });
    }
    const statements = [
      {
        relation: [
          "delegate_permission/common.handle_all_urls",
          "delegate_permission/common.get_login_creds",
        ],
        target: {
          namespace: "android_app",
          package_name: packageName,
          sha256_cert_fingerprints: certificates,
        },
      },
    ];
    return new Response(JSON.stringify(statements), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" },
    });
  }),
});

export default http;

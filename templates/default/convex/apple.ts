import { v } from "convex/values";

import { components } from "./_generated/api";
import { action, internalAction } from "./_generated/server";
import { authComponent } from "./auth";
import { rateLimiter } from "./rateLimit";

const TOKEN_URL = "https://appleid.apple.com/auth/token";
const REVOKE_URL = "https://appleid.apple.com/auth/revoke";

function jwtSubject(jwt: string): string | undefined {
  const segment = jwt.split(".")[1];
  if (!segment) return undefined;
  try {
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const { sub } = JSON.parse(new TextDecoder().decode(bytes)) as { sub?: unknown };
    return typeof sub === "string" ? sub : undefined;
  } catch {
    return undefined;
  }
}

export const storeAuthorizationCode = action({
  args: { code: v.string() },
  returns: v.null(),
  handler: async (ctx, { code }) => {
    const authUser = await authComponent.safeGetAuthUser(ctx);
    if (!authUser) {
      console.warn("[apple] code skipped: not signed in");
      return null;
    }
    const { ok } = await rateLimiter.limit(ctx, "criticalAction", { key: authUser._id });
    if (!ok) {
      console.warn("[apple] code skipped: rate limited");
      return null;
    }

    const clientId = process.env.APPLE_CLIENT_ID;
    const clientSecret = process.env.APPLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      console.warn("[apple] code skipped: APPLE_CLIENT_ID or APPLE_CLIENT_SECRET unset");
      return null;
    }

    const account = (await ctx.runQuery(components.betterAuth.adapter.findOne, {
      model: "account",
      where: [
        { field: "userId", value: authUser._id },
        { field: "providerId", value: "apple", connector: "AND" },
      ],
    })) as { _id: string; accountId: string } | null;
    if (!account) {
      console.warn("[apple] code skipped: no Apple account for this user");
      return null;
    }

    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: clientId,
      client_secret: clientSecret,
    });

    let tokens: { refresh_token?: unknown; id_token?: unknown };
    try {
      const res = await fetch(TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      if (!res.ok) {
        const { error } = (await res.json().catch(() => ({}))) as { error?: unknown };
        console.warn(`[apple] code exchange failed ${res.status}: ${String(error ?? "")}`);
        return null;
      }
      tokens = (await res.json()) as typeof tokens;
    } catch (err) {
      console.warn(`[apple] code exchange threw: ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }

    const refreshToken = tokens.refresh_token;
    const idToken = tokens.id_token;
    if (typeof refreshToken !== "string" || typeof idToken !== "string") {
      console.warn("[apple] code exchange returned no refresh_token or id_token");
      return null;
    }
    if (jwtSubject(idToken) !== account.accountId) {
      console.warn("[apple] code skipped: the token is for another Apple account");
      return null;
    }

    await ctx.runMutation(components.betterAuth.adapter.updateOne, {
      input: {
        model: "account",
        where: [{ field: "_id", value: account._id }],
        update: { refreshToken, updatedAt: Date.now() },
      },
    });
    return null;
  },
});

export const revokeRefreshToken = internalAction({
  args: { refreshToken: v.string() },
  returns: v.null(),
  handler: async (_ctx, { refreshToken }) => {
    const clientId = process.env.APPLE_CLIENT_ID;
    const clientSecret = process.env.APPLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      console.warn("[apple] revoke skipped: APPLE_CLIENT_ID or APPLE_CLIENT_SECRET unset");
      return null;
    }

    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      token: refreshToken,
      token_type_hint: "refresh_token",
    });

    try {
      const res = await fetch(REVOKE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      if (!res.ok) {
        const text = await res.text();
        console.warn(`[apple] revoke failed ${res.status}: ${text}`);
      }
    } catch (err) {
      console.warn(`[apple] revoke threw: ${err instanceof Error ? err.message : String(err)}`);
    }
    return null;
  },
});

import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { parseSetCookieHeader } from "better-auth/cookies";

type LinkGuest = (guestAuthId: string, authId: string) => Promise<void>;

const SIGN_IN_PATHS = new Set(["/sign-in/email", "/sign-in/username"]);

export function keepGuestDuringTwoFactor(linkGuest: LinkGuest): BetterAuthPlugin {
  let guestAuthId: string | undefined;
  const isVerify = ({ path }: { path?: string }) => !!path?.startsWith("/two-factor/verify-");
  return {
    id: "keep-guest-during-two-factor",
    hooks: {
      before: [
        {
          matcher: isVerify,
          handler: createAuthMiddleware(async (ctx) => {
            const challenge = ctx.context.createAuthCookie("two_factor").name;
            if (!(await ctx.getSignedCookie(challenge, ctx.context.secret))) return;
            const session = await getSessionFromCtx(ctx, { disableRefresh: true });
            if (!session?.user.isAnonymous) return;
            guestAuthId = session.user.id;
            const cookie = (ctx.headers?.get("cookie") ?? "")
              .split("; ")
              .filter((c) => !c.startsWith(`${ctx.context.authCookies.sessionToken.name}=`))
              .join("; ");
            return { context: { headers: new Headers({ cookie }) } };
          }),
        },
      ],
      after: [
        {
          matcher: ({ path }) => SIGN_IN_PATHS.has(path ?? ""),
          handler: createAuthMiddleware(async (ctx) => {
            const challenge = ctx.context.createAuthCookie("two_factor").name;
            const sent = parseSetCookieHeader(ctx.context.responseHeaders?.get("set-cookie") ?? "");
            if (!sent.get(challenge)?.value) return;
            const session = await getSessionFromCtx(ctx, { disableRefresh: true });
            if (!session?.user.isAnonymous) return;
            const { name, attributes } = ctx.context.authCookies.sessionToken;
            await ctx.setSignedCookie(name, session.session.token, ctx.context.secret, attributes);
          }),
        },
        {
          matcher: isVerify,
          handler: createAuthMiddleware(async (ctx) => {
            const user = ctx.context.newSession?.user;
            if (!guestAuthId || !user) return;
            await linkGuest(guestAuthId, user.id);
            await ctx.context.internalAdapter.deleteUser(guestAuthId);
          }),
        },
      ],
    },
  };
}

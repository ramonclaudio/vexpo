import { useActionState, useEffect, useState } from "react";
import { useConvex, type ConvexReactClient } from "convex/react";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { Observe } from "expo-observe";

import { api } from "@/convex/_generated/api";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { authClient, guestCookieHeaders } from "@/lib/auth-client";
import { logSignIn } from "@/lib/events";
import { fail, succeed } from "@/lib/form-result";

type AppleState = { error?: string };
const initialState: AppleState = {};

const APPLE_CODE_WAIT_MS = 60_000;

const APPLE_ERRORS: Record<string, string> = {
  ERR_REQUEST_UNKNOWN: "Apple couldn't complete the sign-in. Please try again.",
  ERR_REQUEST_FAILED: "Apple couldn't complete the sign-in. Please try again.",
  ERR_INVALID_RESPONSE: "Apple sent a response we couldn't read. Please try again.",
  ERR_REQUEST_NOT_HANDLED: "Apple couldn't show the sign-in sheet. Please try again.",
  ERR_REQUEST_NOT_INTERACTIVE: "Apple couldn't show the sign-in sheet. Please try again.",
  ERR_WINDOW_UNAVAILABLE: "Apple couldn't show the sign-in sheet. Please try again.",
};

function appleFailure(code: string): Error {
  return new Error(`Apple sign-in failed: ${code}`);
}

function appleErrorMessage(e: unknown): string {
  const code = e instanceof Error && "code" in e ? String(e.code) : "";
  if (__DEV__) console.warn("[AppleAuth]", code, e instanceof Error ? e.message : e);
  return (
    APPLE_ERRORS[code] ?? "Apple sign-in didn't go through. Please try again, or use your email."
  );
}

function storeAppleCode(convex: ConvexReactClient, userId: string, code: string) {
  const watch = convex.watchQuery(api.users.getMe, {});
  let done = false;
  const stop = () => {
    done = true;
    unsubscribe();
    clearTimeout(timer);
  };
  const check = () => {
    if (done) return;
    let me;
    try {
      me = watch.localQueryResult();
    } catch {
      return;
    }
    if (me?.authUserId !== userId) return;
    stop();
    convex.action(api.apple.storeAuthorizationCode, { code }).catch((e: unknown) => {
      if (__DEV__) console.warn("[AppleAuth] code", e instanceof Error ? e.message : e);
    });
  };
  const unsubscribe = watch.onUpdate(check);
  const timer = setTimeout(stop, APPLE_CODE_WAIT_MS);
  check();
}

async function appleSignIn(
  convex: ConvexReactClient,
  successMessage: string,
  wasGuest: boolean,
): Promise<AppleState> {
  try {
    const nonce = Crypto.randomUUID();
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce),
    });

    if (!credential.identityToken) {
      return fail("Apple didn't return an identity token. Please try again.");
    }

    const { givenName, familyName } = credential.fullName ?? {};
    const headers = wasGuest ? await guestCookieHeaders() : undefined;
    const response = await authClient.signIn.social({
      provider: "apple",
      idToken: {
        token: credential.identityToken,
        nonce,
        ...(givenName || familyName
          ? { user: { name: { firstName: givenName ?? "", lastName: familyName ?? "" } } }
          : {}),
      },
      ...(headers ? { fetchOptions: { headers } } : {}),
    });

    if (response.error) {
      if (__DEV__) console.warn("[AppleAuth] server", response.error.status, response.error.code);
      Observe.reportError(appleFailure(String(response.error.code ?? response.error.status)));
      if (response.error.status === 429) {
        return fail("Too many sign-in attempts. Please wait a minute and try again.");
      }
      if (
        response.error.code === "OAUTH_LINK_ERROR" &&
        response.error.message === "account not linked"
      ) {
        return fail("An account with this email already exists. Sign in with your email instead.");
      }
      return fail(
        "We couldn't finish signing you in with Apple. Please try again, or use your email.",
      );
    }
    const userId = response.data && "user" in response.data ? response.data.user.id : undefined;
    if (userId && credential.authorizationCode) {
      storeAppleCode(convex, userId, credential.authorizationCode);
    }
    logSignIn("apple", wasGuest);
    succeed(successMessage);
    return {};
  } catch (e) {
    const code = e instanceof Error && "code" in e ? String(e.code) : "";
    if (code === "ERR_REQUEST_CANCELED") return {};
    Observe.reportError(appleFailure(code || "UNKNOWN"));
    return fail(appleErrorMessage(e));
  }
}

export function useAppleAuth({ successMessage }: { successMessage: string }) {
  const { isGuest } = useAuthStatus();
  const convex = useConvex();
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    AppleAuthentication.isAvailableAsync().then(setAvailable);
  }, []);

  const [state, signIn, isPending] = useActionState<AppleState, void>(
    () => appleSignIn(convex, successMessage, isGuest),
    initialState,
  );

  return { available, signIn, isPending, error: state.error };
}

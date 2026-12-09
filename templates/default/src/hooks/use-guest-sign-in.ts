import { useActionState } from "react";
import { type useRouter } from "expo-router";

import { authClient } from "@/lib/auth-client";
import { haptics } from "@/lib/haptics";
import { fail, succeed } from "@/lib/form-result";

type GuestState = { error?: string };
const initialState: GuestState = {};

function guestSignInError(status?: number): string {
  return status === 429
    ? "Too many tries. Wait a minute and tap it again."
    : "Couldn't start a guest session. Check your connection and try again.";
}

let guestEntryPending = false;

export function takeGuestEntry(): boolean {
  const pending = guestEntryPending;
  guestEntryPending = false;
  return pending;
}

export function useGuestSignIn() {
  const [state, signIn, isPending] = useActionState<GuestState, void>(async () => {
    try {
      const response = await authClient.signIn.anonymous();
      if (response.error) {
        return fail(guestSignInError(response.error.status));
      }
      guestEntryPending = true;
      succeed("Browsing as a guest");
      return {};
    } catch {
      return fail(guestSignInError());
    }
  }, initialState);

  return { signIn, isPending, error: state.error };
}

export function dismissAuth(router: ReturnType<typeof useRouter>) {
  haptics.selection();
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

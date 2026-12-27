import { useActionState } from "react";

import { useAuthStatus } from "@/hooks/use-auth-status";
import { authClient } from "@/lib/auth-client";
import { logSignIn } from "@/lib/events";
import { UNEXPECTED_ERROR, fail, succeed } from "@/lib/form-result";
import { passkeyError } from "@/lib/passkeys";

type PasskeyState = { error?: string };

async function passkeySignIn(wasGuest: boolean): Promise<PasskeyState> {
  try {
    const { error } = await authClient.signIn.passkey();
    if (error) {
      const message = passkeyError(error);
      return message ? fail(message) : {};
    }
    logSignIn("passkey", wasGuest);
    succeed("Signed in with a passkey");
    return {};
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

export function usePasskeySignIn() {
  const { isGuest } = useAuthStatus();
  const [state, signIn, isPending] = useActionState<PasskeyState, void>(
    () => passkeySignIn(isGuest),
    {},
  );
  return { signIn, isPending, error: state.error };
}

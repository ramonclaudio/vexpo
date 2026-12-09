import { useCallback } from "react";
import * as LocalAuthentication from "expo-local-authentication";
import type { LocalAuthenticationError } from "expo-local-authentication";

import { api } from "@/convex/_generated/api";
import { useSignOutMutation } from "@/hooks/use-sign-out-mutation";
import { logAccountDeleted } from "@/lib/events";

const AUTH_UNAVAILABLE_ERRORS = new Set<LocalAuthenticationError>([
  "not_available",
  "not_enrolled",
  "passcode_not_set",
]);

export function useDeleteAccount() {
  const faceId = useCallback(async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Confirm to delete your account",
    });
    if (result.success || AUTH_UNAVAILABLE_ERRORS.has(result.error)) return { ok: true } as const;
    return { ok: false } as const;
  }, []);

  const [deleteAccount, deleteError, isDeleting] = useSignOutMutation(api.users.deleteAccount, {
    gate: faceId,
    pendingAnnouncement: "Deleting account",
    onSuccess: logAccountDeleted,
  });
  return { deleteAccount, deleteError, isDeleting };
}

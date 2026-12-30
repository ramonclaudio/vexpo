import { useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { useOnboarding } from "@/hooks/use-onboarding";
import { resolveAppGate } from "@/lib/app-gate";

export function useAppGate() {
  const { isPending, isAuthenticated, isGuest, hasAccount } = useAuthStatus();
  const me = useQuery(api.users.getMe, isAuthenticated ? {} : "skip");
  const { seen } = useOnboarding();
  return {
    gate: resolveAppGate({ isPending, isAuthenticated, me, seen }),
    isGuest,
    hasAccount,
    isSessionOrphaned: isAuthenticated && me === null,
  };
}

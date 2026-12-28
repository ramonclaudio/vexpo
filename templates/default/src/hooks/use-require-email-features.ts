import { useEffect } from "react";
import { useQuery } from "convex/react";
import { useRouter } from "expo-router";

import { api } from "@/convex/_generated/api";
import { announce } from "@/lib/a11y";

const RESET_UNAVAILABLE = __DEV__
  ? "Password reset is unavailable until email verification is set up. See the Resend setup in the README."
  : "Password reset isn't available.";

export function useRequireEmailFeatures() {
  const router = useRouter();
  const providers = useQuery(api.auth.getEnabledProviders);
  useEffect(() => {
    if (providers !== undefined && providers.emailFeatures === false) {
      announce(RESET_UNAVAILABLE);
      router.replace("/auth/sign-in");
    }
  }, [providers, router]);
}

import { startTransition } from "react";
import { useRouter } from "expo-router";
import { Column } from "@expo/ui";

import { SecondaryButton } from "@/components/ui/capsule-button";
import { HelperText } from "@/components/ui/helper-text";
import { dismissAuth, type useGuestSignIn } from "@/hooks/use-guest-sign-in";

export function GuestOptions({
  screen,
  showGuest,
  isGuest,
  isLoading,
  guest,
}: {
  screen: "sign-in" | "sign-up";
  showGuest: boolean;
  isGuest: boolean;
  isLoading: boolean;
  guest: ReturnType<typeof useGuestSignIn>;
}) {
  const router = useRouter();
  if (showGuest) {
    const skipLabel = screen === "sign-in" ? "Skip sign in" : "Skip sign up";
    return (
      <Column spacing={6} style={{ width: "100%" }}>
        <SecondaryButton
          label={guest.isPending ? "Starting..." : "Continue as guest"}
          onPress={() => startTransition(() => guest.signIn())}
          disabled={isLoading}
          inputLabels={["Continue as guest", "Guest", skipLabel]}
        />
        <HelperText>You can create an account later and keep what you did.</HelperText>
      </Column>
    );
  }
  if (!isGuest) return null;
  return (
    <SecondaryButton
      label="Not now"
      onPress={() => dismissAuth(router)}
      disabled={isLoading}
      filled={false}
    />
  );
}

import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { useAppGate } from "@/hooks/use-app-gate";
import type { SettledGate } from "@/lib/app-gate";
import { useDeepLinkHandler } from "@/hooks/use-deep-link";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { takeGuestEntry } from "@/hooks/use-guest-sign-in";
import { useColors } from "@/hooks/use-theme";
import { useMotionScreenOptions } from "@/hooks/use-motion-screen-options";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { FontFamily } from "@/constants/layout";
import { LoadingScreen } from "@/components/ui/loading-screen";

import { AppErrorBoundary } from "@/components/ui/error-boundary";

export { AppErrorBoundary as ErrorBoundary } from "@/components/ui/error-boundary";

export const unstable_settings = { anchor: "(tabs)" } as const;

const GATE_SCREEN = {
  "signed-out": "auth",
  welcome: "welcome",
  restore: "restore-account",
  app: "(tabs)",
} as const satisfies Record<SettledGate, string>;

export default function AppLayout() {
  const colors = useColors();
  const { gate, isGuest, hasAccount, isSessionOrphaned } = useAppGate();

  const [settled, setSettled] = useState<SettledGate | null>(null);
  if (gate !== "loading" && gate !== settled) setSettled(gate);
  const shown = gate !== "loading" ? gate : isGuest ? null : settled;

  useEffect(() => {
    if (isSessionOrphaned) authClient.$store.notify("$sessionSignal");
  }, [isSessionOrphaned]);

  useDeepLinkHandler(gate === "app");
  usePushNotifications(gate === "app" && hasAccount);

  const router = useRouter();
  useEffect(() => {
    if (!isGuest || (gate !== "app" && gate !== "welcome")) return;
    if (takeGuestEntry()) router.replace(gate === "app" ? "/" : "/welcome");
  }, [isGuest, gate, router]);

  const reduceMotion = useReducedMotion();
  const motion = useMotionScreenOptions();
  const titleStyle = { fontFamily: FontFamily.semiBold };

  if (shown === null) return <LoadingScreen />;

  return (
    <Stack
      unstable_screenErrorBoundary={AppErrorBoundary}
      screenOptions={{
        ...motion,
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerBackTitle: "Back",
        headerShadowVisible: false,
      }}
    >
      <Stack.Protected guard={shown === "welcome"}>
        <Stack.Screen name="welcome" options={{ gestureEnabled: false, animation: "fade" }} />
      </Stack.Protected>

      <Stack.Protected guard={shown === "app"} redirectTo={GATE_SCREEN[shown]}>
        <Stack.Screen name="(tabs)" />

        <Stack.Screen name="help">
          <Stack.Header transparent={process.env.EXPO_OS === "ios"} />
          <Stack.Title style={titleStyle}>Help</Stack.Title>
          <Stack.Screen.BackButton displayMode="minimal">Back</Stack.Screen.BackButton>
        </Stack.Screen>

        <Stack.Screen name="privacy">
          <Stack.Header transparent={process.env.EXPO_OS === "ios"} />
          <Stack.Title style={titleStyle}>Privacy</Stack.Title>
          <Stack.Screen.BackButton displayMode="minimal" withMenu>
            Back
          </Stack.Screen.BackButton>
        </Stack.Screen>

        <Stack.Screen name="profile/index" options={{ headerShown: true }}>
          <Stack.Header transparent={process.env.EXPO_OS === "ios"} />
          <Stack.Title style={titleStyle}>Profile</Stack.Title>
          <Stack.Screen.BackButton displayMode="minimal">Back</Stack.Screen.BackButton>
        </Stack.Screen>

        <Stack.Protected guard={hasAccount}>
          <Stack.Screen
            name="profile/change-password"
            options={{ headerShown: true, presentation: "modal" }}
          >
            <Stack.Header transparent={process.env.EXPO_OS === "ios"} />
            <Stack.Title style={titleStyle}>Password</Stack.Title>
            <Stack.Screen.BackButton>Profile</Stack.Screen.BackButton>
          </Stack.Screen>

          <Stack.Screen
            name="profile/two-factor"
            options={{ headerShown: true, presentation: "modal" }}
          >
            <Stack.Header transparent={process.env.EXPO_OS === "ios"} />
            <Stack.Title style={titleStyle}>Two-factor</Stack.Title>
            <Stack.Screen.BackButton>Profile</Stack.Screen.BackButton>
          </Stack.Screen>

          <Stack.Screen
            name="profile/passkeys"
            options={{ headerShown: true, presentation: "modal" }}
          >
            <Stack.Header transparent={process.env.EXPO_OS === "ios"} />
            <Stack.Title style={titleStyle}>Passkeys</Stack.Title>
            <Stack.Screen.BackButton>Profile</Stack.Screen.BackButton>
          </Stack.Screen>

          <Stack.Screen name="sessions" options={{ headerShown: true }}>
            <Stack.Header transparent={process.env.EXPO_OS === "ios"} />
            <Stack.Title style={titleStyle}>Sessions</Stack.Title>
            <Stack.Screen.BackButton displayMode="minimal">Back</Stack.Screen.BackButton>
          </Stack.Screen>
        </Stack.Protected>
      </Stack.Protected>

      <Stack.Protected guard={shown === "restore"}>
        <Stack.Screen name="restore-account" options={{ gestureEnabled: false }} />
      </Stack.Protected>

      <Stack.Protected guard={shown === "signed-out" || isGuest}>
        <Stack.Screen
          name="auth"
          options={{
            presentation: isGuest ? "fullScreenModal" : "card",
            gestureEnabled: isGuest,
            animation: reduceMotion ? "fade" : "fade_from_bottom",
            animationDuration: reduceMotion ? 150 : 250,
          }}
        />
      </Stack.Protected>
    </Stack>
  );
}

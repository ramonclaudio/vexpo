import { Stack, useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { useEffect } from "react";

import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { useDeepLinkHandler } from "@/hooks/use-deep-link";
import { takeGuestEntry } from "@/hooks/use-guest-sign-in";
import { useOnboarding } from "@/hooks/use-onboarding";
import { Colors } from "@/constants/theme";
import { useMotionScreenOptions } from "@/hooks/use-motion-screen-options";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { FontFamily } from "@/constants/layout";
import { LoadingScreen } from "@/components/ui/loading-screen";

import { AppErrorBoundary } from "@/components/ui/error-boundary";

export { AppErrorBoundary as ErrorBoundary } from "@/components/ui/error-boundary";

export function SuspenseFallback() {
  return <LoadingScreen />;
}

export const unstable_settings = { anchor: "(tabs)" } as const;

export default function AppLayout() {
  const { isAuthenticated, isGuest, hasAccount } = useAuthStatus();

  const me = useQuery(api.users.getMe, isAuthenticated ? {} : "skip");
  const isAccountDeleted = !!me?.deletedAt;
  const isSessionOrphaned = isAuthenticated && me === null;

  useEffect(() => {
    if (isSessionOrphaned) authClient.$store.notify("$sessionSignal");
  }, [isSessionOrphaned]);

  const { seen } = useOnboarding();

  useDeepLinkHandler(isAuthenticated && me !== undefined && !isAccountDeleted && seen);

  const router = useRouter();
  useEffect(() => {
    if (isGuest && me !== undefined && !isAccountDeleted && takeGuestEntry()) {
      router.replace(seen ? "/" : "/welcome");
    }
  }, [isGuest, me, isAccountDeleted, seen, router]);

  const reduceMotion = useReducedMotion();
  const motion = useMotionScreenOptions();
  const titleStyle = { fontFamily: FontFamily.semiBold };

  if (isAuthenticated && me === undefined) return <LoadingScreen />;

  return (
    <Stack
      unstable_screenErrorBoundary={AppErrorBoundary}
      screenOptions={{
        ...motion,
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        headerBackTitle: "Back",
        headerShadowVisible: false,
      }}
    >
      <Stack.Protected guard={isAuthenticated && !isAccountDeleted && !seen}>
        <Stack.Screen name="welcome" options={{ gestureEnabled: false, animation: "fade" }} />
      </Stack.Protected>

      <Stack.Protected guard={isAuthenticated && !isAccountDeleted && seen}>
        <Stack.Screen name="(tabs)" />

        <Stack.Screen name="help">
          <Stack.Header transparent />
          <Stack.Title style={titleStyle}>Help</Stack.Title>
          <Stack.Screen.BackButton displayMode="minimal">Back</Stack.Screen.BackButton>
        </Stack.Screen>

        <Stack.Screen name="privacy">
          <Stack.Header transparent />
          <Stack.Title style={titleStyle}>Privacy</Stack.Title>
          <Stack.Screen.BackButton displayMode="minimal" withMenu>
            Back
          </Stack.Screen.BackButton>
        </Stack.Screen>

        <Stack.Screen
          name="linked"
          options={{
            headerShown: true,
            title: "Linked",
            headerTitleStyle: titleStyle,
            presentation: "formSheet",
            sheetAllowedDetents: [0.5, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 24,
            sheetLargestUndimmedDetentIndex: 0,
          }}
        />

        <Stack.Screen name="profile/index" options={{ headerShown: true }}>
          <Stack.Header transparent />
          <Stack.Title style={titleStyle}>Profile</Stack.Title>
          <Stack.Screen.BackButton displayMode="minimal">Back</Stack.Screen.BackButton>
        </Stack.Screen>

        <Stack.Protected guard={hasAccount}>
          <Stack.Screen
            name="profile/change-password"
            options={{ headerShown: true, presentation: "modal" }}
          >
            <Stack.Header transparent />
            <Stack.Title style={titleStyle}>Password</Stack.Title>
            <Stack.Screen.BackButton>Profile</Stack.Screen.BackButton>
          </Stack.Screen>

          <Stack.Screen name="sessions" options={{ headerShown: true }}>
            <Stack.Header transparent />
            <Stack.Title style={titleStyle}>Sessions</Stack.Title>
            <Stack.Screen.BackButton displayMode="minimal">Back</Stack.Screen.BackButton>
          </Stack.Screen>
        </Stack.Protected>
      </Stack.Protected>

      <Stack.Protected guard={isAuthenticated && isAccountDeleted}>
        <Stack.Screen
          name="restore-account"
          options={{ gestureEnabled: false }}
        />
      </Stack.Protected>

      <Stack.Protected guard={!hasAccount}>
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

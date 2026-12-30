import { ConvexReactClient } from "convex/react";
import { getRandomValues } from "expo-crypto";
import { Observe, ObserveRoot, useObserve } from "expo-observe";
import { Stack, ThemeProvider as NavigationThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";

import { registerDevMenuItems } from "@/lib/dev-menu";
import { applyStoredConsent } from "@/lib/diagnostics";
import { authClient } from "@/lib/auth-client";
import { BetterAuthConvexProvider } from "@/lib/convex-auth";
import { env } from "@/lib/env";
import { useAppGate } from "@/hooks/use-app-gate";
import { useColorScheme, useColors } from "@/hooks/use-theme";
import { useMotionScreenOptions } from "@/hooks/use-motion-screen-options";
import { useWidgetSync } from "@/hooks/use-widget-sync";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { UpdateBanner } from "@/components/ui/update-banner";
import { Duration } from "@/constants/ui";
import { NavigationDark, NavigationLight, SchemeColors } from "@/constants/theme";

globalThis.crypto ??= { getRandomValues } as Crypto;

const convex = new ConvexReactClient(env.convexUrl, {
  unsavedChangesWarning: false,
  initialAuthTokenReuse: true,
});

export { AppErrorBoundary as ErrorBoundary } from "@/components/ui/error-boundary";

Observe.configure({
  ...(process.env.EXPO_PUBLIC_OBSERVE_ENVIRONMENT && {
    environment: process.env.EXPO_PUBLIC_OBSERVE_ENVIRONMENT,
  }),
  integrations: {
    "expo-router": { filteredParams: ["email", "otp"] },
    "expo-image": true,
    "expo-updates": { ignoredCodes: ["UpdateServerUnreachable"] },
  },
});
applyStoredConsent();

if (__DEV__) registerDevMenuItems();

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: Duration.splash, fade: true });

function RootLayout() {
  return (
    <BetterAuthConvexProvider client={convex}>
      <RootNavigator />
    </BetterAuthConvexProvider>
  );
}

export default ObserveRoot.wrap(RootLayout);

function RootNavigator() {
  const colors = useColors();
  const { isPending } = authClient.useSession();
  const colorScheme = useColorScheme();
  const motion = useMotionScreenOptions();
  const { markInteractive } = useObserve();

  const isProfileLoading = useAppGate().gate === "loading";
  const [profileWaitOver, setProfileWaitOver] = useState(false);

  useWidgetSync();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(SchemeColors[colorScheme].background);
  }, [colorScheme]);

  useEffect(() => {
    const id = setTimeout(() => setProfileWaitOver(true), Duration.profileWait);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (isPending) return;
    if (!isProfileLoading || profileWaitOver) SplashScreen.hide();
    if (!isProfileLoading) markInteractive();
  }, [isPending, isProfileLoading, profileWaitOver, markInteractive]);

  return (
    <NavigationThemeProvider value={colorScheme === "dark" ? NavigationDark : NavigationLight}>
      <Stack
        screenOptions={{
          ...motion,
          headerShown: false,
          statusBarStyle: colorScheme === "dark" ? "light" : "dark",
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(app)" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <OfflineBanner />
      <UpdateBanner />
    </NavigationThemeProvider>
  );
}

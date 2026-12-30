import { ConvexReactClient } from "convex/react";
import { getRandomValues } from "expo-crypto";
import { Observe, ObserveRoot, useObserve } from "expo-observe";
import { Stack, ThemeProvider as NavigationThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { Suspense, useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";

import { registerDevMenuItems } from "@/lib/dev-menu";
import { applyStoredConsent } from "@/lib/diagnostics";
import { authClient } from "@/lib/auth-client";
import { BetterAuthConvexProvider } from "@/lib/convex-auth";
import { assetModules } from "@/lib/assets";
import { useAssets } from "expo-asset";
import { env } from "@/lib/env";
import { useAppGate } from "@/hooks/use-app-gate";
import { useColorScheme } from "@/hooks/use-theme";
import { useMotionScreenOptions } from "@/hooks/use-motion-screen-options";
import { useWidgetSync } from "@/hooks/use-widget-sync";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { UpdateBanner } from "@/components/ui/update-banner";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { Duration } from "@/constants/ui";
import { Colors, NavigationDark, NavigationLight } from "@/constants/theme";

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
    "react-native-reanimated": true,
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
      <Suspense fallback={<LoadingScreen />}>
        <RootNavigator />
      </Suspense>
    </BetterAuthConvexProvider>
  );
}

export default ObserveRoot.wrap(RootLayout);

function RootNavigator() {
  const { isPending } = authClient.useSession();
  const colorScheme = useColorScheme();
  const motion = useMotionScreenOptions();
  const [assets, assetError] = useAssets(assetModules);
  const { markInteractive } = useObserve();

  const isProfileLoading = useAppGate().gate === "loading";
  const [profileWaitOver, setProfileWaitOver] = useState(false);

  useWidgetSync();

  useEffect(() => {
    const id = setTimeout(() => setProfileWaitOver(true), Duration.profileWait);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (assetError && __DEV__) console.warn("[assets] failed to load:", assetError);
    if (!isPending && (assets || assetError) && (!isProfileLoading || profileWaitOver)) {
      SplashScreen.hide();
      markInteractive();
    }
  }, [isPending, assets, assetError, isProfileLoading, profileWaitOver, markInteractive]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Colors.background }}>
      <NavigationThemeProvider value={colorScheme === "dark" ? NavigationDark : NavigationLight}>
        <Stack
          screenOptions={{
            ...motion,
            headerShown: false,
            statusBarStyle: colorScheme === "dark" ? "light" : "dark",
            contentStyle: { backgroundColor: Colors.background },
          }}
        >
          <Stack.Screen name="(app)" />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="auto" />
        <OfflineBanner />
        <UpdateBanner />
      </NavigationThemeProvider>
    </GestureHandlerRootView>
  );
}

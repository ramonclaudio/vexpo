import { Stack } from "expo-router";

import { Colors } from "@/constants/theme";
import { useMotionScreenOptions } from "@/hooks/use-motion-screen-options";
import { LoadingScreen } from "@/components/ui/loading-screen";

import { AppErrorBoundary } from "@/components/ui/error-boundary";

export { AppErrorBoundary as ErrorBoundary } from "@/components/ui/error-boundary";

export function SuspenseFallback() {
  return <LoadingScreen />;
}

export default function AuthLayout() {
  const motion = useMotionScreenOptions();
  return (
    <Stack
      unstable_screenErrorBoundary={AppErrorBoundary}
      screenOptions={{
        ...motion,
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="forgot-password" unstable_requiredScreensBelow={["sign-in"]} />
      <Stack.Screen
        name="reset-password"
        unstable_requiredScreensBelow={["sign-in", "forgot-password"]}
      />
    </Stack>
  );
}

import { Stack } from "expo-router";

import { useColors } from "@/hooks/use-theme";
import { useMotionScreenOptions } from "@/hooks/use-motion-screen-options";

import { AppErrorBoundary } from "@/components/ui/error-boundary";

export { AppErrorBoundary as ErrorBoundary } from "@/components/ui/error-boundary";

export default function AuthLayout() {
  const colors = useColors();
  const motion = useMotionScreenOptions();
  return (
    <Stack
      unstable_screenErrorBoundary={AppErrorBoundary}
      screenOptions={{
        ...motion,
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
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

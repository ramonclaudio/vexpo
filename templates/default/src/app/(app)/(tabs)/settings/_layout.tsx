import { Stack } from "expo-router";

import { Colors } from "@/constants/theme";
import { useMotionScreenOptions } from "@/hooks/use-motion-screen-options";
import { FontFamily } from "@/constants/layout";
import { LoadingScreen } from "@/components/ui/loading-screen";

export const unstable_settings = {
  anchor: "index",
};

export function SuspenseFallback() {
  return <LoadingScreen />;
}

export default function SettingsLayout() {
  const motion = useMotionScreenOptions();

  return (
    <Stack
      screenOptions={{
        ...motion,
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="preferences" options={{ headerShown: true }}>
        <Stack.Header transparent />
        <Stack.Title style={{ fontFamily: FontFamily.semiBold }}>Preferences</Stack.Title>
        <Stack.Screen.BackButton>Settings</Stack.Screen.BackButton>
      </Stack.Screen>
    </Stack>
  );
}

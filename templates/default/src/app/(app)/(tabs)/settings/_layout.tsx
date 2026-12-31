import { Stack } from "expo-router";

import { EMPTY_HEADER } from "@/constants/header";
import { useColors } from "@/hooks/use-theme";
import { useMotionScreenOptions } from "@/hooks/use-motion-screen-options";
import { FontFamily } from "@/constants/layout";

export const unstable_settings = {
  anchor: "index",
};

export default function SettingsLayout() {
  const colors = useColors();
  const motion = useMotionScreenOptions();

  return (
    <Stack
      screenOptions={{
        ...motion,
        headerShown: false,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Settings", ...EMPTY_HEADER }} />
      <Stack.Screen name="preferences" options={{ headerShown: true }}>
        <Stack.Header transparent={process.env.EXPO_OS === "ios"} />
        <Stack.Title style={{ fontFamily: FontFamily.semiBold }}>Preferences</Stack.Title>
        <Stack.Screen.BackButton>Settings</Stack.Screen.BackButton>
      </Stack.Screen>
    </Stack>
  );
}

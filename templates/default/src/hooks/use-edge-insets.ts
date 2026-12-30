import { useSafeAreaInsets } from "react-native-safe-area-context";

export function useEdgeInsets(): { top: number; bottom: number } {
  const { top, bottom } = useSafeAreaInsets();
  return process.env.EXPO_OS === "android" ? { top, bottom } : { top: 0, bottom: 0 };
}

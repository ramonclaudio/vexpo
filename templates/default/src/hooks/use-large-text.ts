import { useWindowDimensions } from "react-native";

import { LARGE_TEXT_SCALE } from "@/constants/ui";

export function useLargeText(): boolean {
  return useWindowDimensions().fontScale > LARGE_TEXT_SCALE;
}

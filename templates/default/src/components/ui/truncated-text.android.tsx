import { Text } from "@expo/ui/jetpack-compose";

import type { TruncatedTextProps } from "@/components/ui/truncated-text";
import { useColors } from "@/hooks/use-theme";
import { fontFamily } from "@/lib/dynamic-font";

// Expo bug: numberOfLines on the universal Text doesn't add "…" on Android.
export function TruncatedText({
  size,
  weight,
  color,
  lines,
  modifiers = [],
  children,
}: TruncatedTextProps) {
  const colors = useColors();
  return (
    <Text
      color={color ?? colors.foreground}
      maxLines={lines}
      overflow="ellipsis"
      style={{ fontSize: size, fontFamily: fontFamily({ weight }) }}
      modifiers={modifiers}
    >
      {children}
    </Text>
  );
}

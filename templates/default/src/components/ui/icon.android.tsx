import { Icon as UIIcon } from "@expo/ui";
import { semantics } from "@expo/ui/jetpack-compose/modifiers";
import { useWindowDimensions } from "react-native";

import type { IconProps } from "@/components/ui/icon";
import { LARGE_TEXT_SCALE } from "@/constants/ui";
import { useColors } from "@/hooks/use-theme";
import { iconSource } from "@/lib/icon-source";

export function Icon({ name, size, color, modifiers = [], ...props }: IconProps) {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  return (
    <UIIcon
      {...props}
      name={iconSource(name)}
      size={size * Math.min(fontScale, LARGE_TEXT_SCALE)}
      color={color ?? colors.foreground}
      modifiers={[semantics({ hideFromAccessibility: true }), ...modifiers]}
    />
  );
}

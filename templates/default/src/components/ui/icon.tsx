import { type ComponentProps } from "react";
import { Icon as UIIcon } from "@expo/ui";
import { accessibilityHidden, dynamicTypeSize } from "@expo/ui/swift-ui/modifiers";

import type { IconName } from "@/constants/material-icons";
import { DynamicType } from "@/constants/ui";
import { useColors } from "@/hooks/use-theme";
import { dynamicFont } from "@/lib/dynamic-font";

export type IconProps = Omit<ComponentProps<typeof UIIcon>, "name" | "size"> & {
  name: IconName;
  size: number;
};

export function Icon({ size, color, modifiers = [], ...props }: IconProps) {
  const colors = useColors();
  return (
    <UIIcon
      {...props}
      color={color ?? colors.foreground}
      modifiers={[
        dynamicFont({ size }),
        dynamicTypeSize({ max: DynamicType.control }),
        accessibilityHidden(true),
        ...modifiers,
      ]}
    />
  );
}

import { type ComponentProps } from "react";
import { Text as UIText } from "@expo/ui";
import { accessibilityAddTraits } from "@expo/ui/swift-ui/modifiers";
import type { ColorValue } from "react-native";

import { useColors } from "@/hooks/use-theme";
import { dynamicFont, fontFamily, type FontOptions } from "@/lib/dynamic-font";

type TextStyle = NonNullable<ComponentProps<typeof UIText>["textStyle"]>;

export function Text({
  size,
  weight,
  mono,
  color,
  align,
  letterSpacing,
  header = false,
  modifiers = [],
  ...props
}: Omit<ComponentProps<typeof UIText>, "textStyle"> &
  FontOptions & {
    color?: ColorValue;
    align?: TextStyle["textAlign"];
    letterSpacing?: number;
    header?: boolean;
  }) {
  const colors = useColors();
  return (
    <UIText
      {...props}
      textStyle={{
        fontSize: size,
        fontFamily: fontFamily({ weight, mono }),
        color: color ?? colors.foreground,
        textAlign: align,
        letterSpacing,
      }}
      modifiers={[
        dynamicFont({ size, weight, mono }),
        ...(header ? [accessibilityAddTraits(["isHeader"])] : []),
        ...modifiers,
      ]}
    />
  );
}

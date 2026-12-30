import { type ComponentProps } from "react";
import { TextInput } from "@expo/ui";
import { accessibilityHint, frame } from "@expo/ui/swift-ui/modifiers";
import type { ColorValue } from "react-native";

import { ButtonTokens } from "@/constants/layout";
import { useColors } from "@/hooks/use-theme";
import { dynamicFont, fontFamily } from "@/lib/dynamic-font";

const isAndroid = process.env.EXPO_OS === "android";
const SINGLE_LINE_PADDING = isAndroid ? (ButtonTokens.height - 21) / 2 : 0;

export type TextInputProps = ComponentProps<typeof TextInput>;
export type TextFieldState = NonNullable<TextInputProps["value"]>;

export function CapsuleTextField({
  hint,
  color,
  multiline = false,
  modifiers = [],
  ...props
}: TextInputProps & { hint?: string; color?: ColorValue }) {
  const colors = useColors();
  return (
    <TextInput
      {...props}
      multiline={multiline}
      style={{
        width: "100%",
        paddingHorizontal: 16,
        paddingVertical: multiline ? 12 : SINGLE_LINE_PADDING,
        backgroundColor: colors.muted,
        borderRadius: multiline ? 20 : ButtonTokens.height / 2,
      }}
      placeholderTextColor={isAndroid ? colors.mutedForeground : undefined}
      cursorColor={isAndroid ? colors.primary : undefined}
      textStyle={{ fontSize: 16, fontFamily: fontFamily({}), color: color ?? colors.foreground }}
      modifiers={[
        ...modifiers,
        dynamicFont({ size: 16 }),
        ...(multiline ? [] : [frame({ minHeight: ButtonTokens.height })]),
        ...(hint ? [accessibilityHint(hint)] : []),
      ]}
    />
  );
}

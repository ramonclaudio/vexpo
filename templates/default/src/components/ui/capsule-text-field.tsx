import { type ComponentProps } from "react";
import { TextField } from "@expo/ui/swift-ui";
import {
  background,
  frame,
  onSubmit as onSubmitModifier,
  padding,
  shapes,
  textFieldStyle,
} from "@expo/ui/swift-ui/modifiers";

import { useDynamicFont } from "@/lib/dynamic-font";
import { ButtonTokens } from "@/constants/layout";
import { Colors } from "@/constants/theme";

export type TextFieldState = NonNullable<ComponentProps<typeof TextField>["text"]>;

type Props = ComponentProps<typeof TextField> & { onSubmit?: () => void };

export function CapsuleTextField({ modifiers, onSubmit, ...props }: Props) {
  const dfont = useDynamicFont();
  return (
    <TextField
      {...props}
      modifiers={[
        textFieldStyle("plain"),
        padding({ horizontal: 16 }),
        frame({ maxWidth: Infinity, minHeight: ButtonTokens.height }),
        background(Colors.muted, shapes.capsule()),
        ...(modifiers ?? []),
        ...(onSubmit ? [onSubmitModifier(onSubmit)] : []),
        dfont({ size: 16 }),
      ]}
    />
  );
}

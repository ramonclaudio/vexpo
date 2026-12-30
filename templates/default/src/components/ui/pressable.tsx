import { type ComponentProps, type ReactNode } from "react";
import { Button } from "@expo/ui";
import { HStack } from "@expo/ui/swift-ui";
import {
  accessibilityHint,
  accessibilityInputLabels,
  accessibilityLabel,
  contentShape,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";

export type PressableProps = Pick<
  ComponentProps<typeof Button>,
  "disabled" | "modifiers" | "style"
> & {
  children: ReactNode;
  onPress: () => void;
  minWidth?: number;
  minHeight?: number;
  label?: string;
  hint?: string;
  inputLabels?: string[];
};

export function Pressable({
  children,
  minWidth,
  minHeight,
  label,
  hint,
  inputLabels,
  style,
  modifiers = [],
  ...props
}: PressableProps) {
  const maxWidth = style?.width === "100%" ? Infinity : undefined;
  return (
    <Button
      {...props}
      variant="text"
      style={style}
      modifiers={[
        ...(label ? [accessibilityLabel(label)] : []),
        ...(hint ? [accessibilityHint(hint)] : []),
        ...(inputLabels ? [accessibilityInputLabels(inputLabels)] : []),
        ...modifiers,
      ]}
    >
      <HStack
        modifiers={[frame({ minWidth, maxWidth, minHeight }), contentShape(shapes.rectangle())]}
      >
        {children}
      </HStack>
    </Button>
  );
}

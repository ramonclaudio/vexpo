import { type ComponentProps } from "react";
import { Row } from "@expo/ui";
import {
  accessibilityElement,
  accessibilityLabel,
  contentTransition,
} from "@expo/ui/swift-ui/modifiers";
import type { ColorValue } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { IconName } from "@/constants/material-icons";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useColors } from "@/hooks/use-theme";

export function IconText({
  icon,
  color,
  size = 14,
  children,
  modifiers,
}: {
  icon: IconName;
  color: ColorValue;
  size?: number;
  children: string;
  modifiers?: ComponentProps<typeof Row>["modifiers"];
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Row spacing={6} alignment="center" modifiers={modifiers}>
      <Icon
        name={icon}
        size={size}
        color={color}
        modifiers={
          reduceMotion
            ? []
            : [contentTransition("symbolEffect", { symbolEffect: { effect: "replace" } })]
        }
      />
      <Text size={size} color={color}>
        {children}
      </Text>
    </Row>
  );
}

export function ErrorText({ children }: { children: string }) {
  const colors = useColors();
  return (
    <IconText
      icon="exclamationmark.triangle.fill"
      color={colors.destructive}
      modifiers={[accessibilityElement("combine"), accessibilityLabel(`Error: ${children}`)]}
    >
      {children}
    </IconText>
  );
}

export function SuccessText({ children }: { children: string }) {
  const colors = useColors();
  return (
    <IconText icon="checkmark.circle.fill" color={colors.success}>
      {children}
    </IconText>
  );
}

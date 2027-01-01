import { type ComponentProps, type ReactNode } from "react";
import { Host, ScrollView, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  defaultScrollAnchorForRole,
  foregroundStyle,
  frame,
  lineLimit,
  padding,
  scrollDismissesKeyboard,
  scrollPosition,
  scrollTargetLayout,
} from "@expo/ui/swift-ui/modifiers";

import { ContentWidth } from "@/constants/layout";
import { Colors } from "@/constants/theme";
import { useDynamicFont } from "@/lib/dynamic-font";

type HostProps = ComponentProps<typeof Host>;

export const readableWidth = [frame({ maxWidth: ContentWidth }), frame({ maxWidth: Infinity })];

export function Page({
  children,
  footer,
  top = 60,
  anchored = true,
  scrollTo,
  alignment,
  modifiers,
}: {
  children: ReactNode;
  footer?: ReactNode;
  top?: number;
  anchored?: boolean;
  scrollTo?: Parameters<typeof scrollPosition>;
  alignment?: HostProps["alignment"];
  modifiers?: HostProps["modifiers"];
}) {
  return (
    <Host
      alignment={alignment}
      seedColor={Colors.primary}
      style={{ flex: 1, backgroundColor: Colors.background }}
      modifiers={modifiers}
    >
      <ScrollView
        modifiers={[
          scrollDismissesKeyboard("interactively"),
          ...(scrollTo ? [scrollPosition(...scrollTo)] : []),
          ...(anchored ? [defaultScrollAnchorForRole("center", "sizeChanges")] : []),
        ]}
      >
        <VStack
          spacing={20}
          alignment="leading"
          modifiers={[
            padding({ horizontal: 24, top, bottom: 40 }),
            ...readableWidth,
            ...(scrollTo ? [scrollTargetLayout()] : []),
          ]}
        >
          {children}
        </VStack>
      </ScrollView>
      {footer}
    </Host>
  );
}

export function PageTitle({
  children,
  subtitle,
  size = 28,
  subtitleSize = 16,
  reserveLines = false,
}: {
  children: string;
  subtitle: string;
  size?: number;
  subtitleSize?: number;
  reserveLines?: boolean;
}) {
  const dfont = useDynamicFont();
  return (
    <VStack spacing={6} alignment="leading">
      <Text modifiers={[dfont({ size, weight: "bold" }), accessibilityAddTraits(["isHeader"])]}>
        {children}
      </Text>
      <Text
        modifiers={[
          dfont({ size: subtitleSize }),
          foregroundStyle(Colors.mutedForeground),
          ...(reserveLines ? [lineLimit({ min: 2, max: 10 })] : []),
        ]}
      >
        {subtitle}
      </Text>
    </VStack>
  );
}

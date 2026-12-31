import { type ComponentProps, type ReactNode } from "react";
import { Column, Host } from "@expo/ui";
import { scrollTargetLayout } from "@expo/ui/swift-ui/modifiers";

import { ReadableColumn } from "@/components/ui/readable-column";
import { ScrollArea, type ScrollAreaProps } from "@/components/ui/scroll-area";
import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";
import { useEdgeInsets } from "@/hooks/use-edge-insets";
import { lines } from "@/lib/modifiers";

export function Screen(props: ComponentProps<typeof Host>) {
  const colors = useColors();
  return (
    <Host
      seedColor={colors.primary}
      style={{ flex: 1, backgroundColor: colors.background }}
      {...props}
    />
  );
}

export function Page({
  children,
  footer,
  top,
  headerless = top === undefined,
  spacing = 20,
  alignment,
  scrollTo,
  ...scroll
}: ScrollAreaProps & {
  footer?: ReactNode;
  top?: number;
  headerless?: boolean;
  spacing?: number;
  alignment?: ComponentProps<typeof Column>["alignment"];
}) {
  const colors = useColors();
  const insets = useEdgeInsets();
  return (
    <Screen
      style={{
        flex: 1,
        backgroundColor: colors.background,
        marginTop: headerless ? insets.top : 0,
      }}
    >
      <ScrollArea scrollTo={scrollTo} {...scroll}>
        <ReadableColumn
          spacing={spacing}
          alignment={alignment}
          style={{
            paddingHorizontal: 24,
            paddingTop: top ?? 60,
            paddingBottom: insets.bottom + 40,
          }}
          modifiers={scrollTo ? [scrollTargetLayout()] : []}
        >
          {children}
        </ReadableColumn>
      </ScrollArea>
      {footer}
    </Screen>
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
  const colors = useColors();
  return (
    <Column spacing={6}>
      <Text header size={size} weight="bold">
        {children}
      </Text>
      <Text
        size={subtitleSize}
        color={colors.mutedForeground}
        modifiers={reserveLines ? [lines(2, 10)] : []}
      >
        {subtitle}
      </Text>
    </Column>
  );
}

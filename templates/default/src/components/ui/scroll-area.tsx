import { type ComponentProps, type ReactNode } from "react";
import { ScrollView } from "@expo/ui";
import { useNativeState } from "@expo/ui/swift-ui";
import {
  defaultScrollAnchor,
  defaultScrollAnchorForRole,
  refreshable,
  scrollDismissesKeyboard,
  scrollPosition,
} from "@expo/ui/swift-ui/modifiers";

export const useScrollTarget = () => useNativeState<string | null>(null);

export type ScrollAreaProps = {
  children: ReactNode;
  anchored?: boolean;
  centered?: boolean;
  scrollTo?: Parameters<typeof scrollPosition>;
  onRefresh?: () => Promise<void>;
  modifiers?: ComponentProps<typeof ScrollView>["modifiers"];
};

export function ScrollArea({
  children,
  anchored = true,
  centered = false,
  scrollTo,
  onRefresh,
  modifiers = [],
}: ScrollAreaProps) {
  return (
    <ScrollView
      modifiers={[
        scrollDismissesKeyboard("interactively"),
        ...(onRefresh ? [refreshable(onRefresh)] : []),
        ...(scrollTo ? [scrollPosition(...scrollTo)] : []),
        ...(centered
          ? [defaultScrollAnchor("center")]
          : anchored
            ? [defaultScrollAnchorForRole("center", "sizeChanges")]
            : []),
        ...modifiers,
      ]}
    >
      {children}
    </ScrollView>
  );
}

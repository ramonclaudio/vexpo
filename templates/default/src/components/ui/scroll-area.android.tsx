import { useState } from "react";
import { ScrollView } from "@expo/ui";
import { Box, PullToRefreshBox, useNativeState } from "@expo/ui/jetpack-compose";
import {
  fillMaxSize,
  fillMaxWidth,
  imePadding,
  scrollDismissesKeyboard,
} from "@expo/ui/jetpack-compose/modifiers";

import type { ScrollAreaProps } from "@/components/ui/scroll-area";
import { useColors } from "@/hooks/use-theme";

export const useScrollTarget = () => useNativeState<string | null>(null);

export function ScrollArea({ children, centered = false, onRefresh }: ScrollAreaProps) {
  const colors = useColors();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const content = (
    <Box
      contentAlignment={centered ? "center" : "topCenter"}
      modifiers={[fillMaxSize(), imePadding()]}
    >
      <ScrollView modifiers={[fillMaxWidth(), scrollDismissesKeyboard()]}>{children}</ScrollView>
    </Box>
  );
  if (!onRefresh) return content;

  const refresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setIsRefreshing(false);
  };
  return (
    <PullToRefreshBox
      contentAlignment="topCenter"
      isRefreshing={isRefreshing}
      onRefresh={() => void refresh()}
      indicator={{ color: colors.primary, containerColor: colors.muted }}
      modifiers={[fillMaxSize()]}
    >
      {content}
    </PullToRefreshBox>
  );
}

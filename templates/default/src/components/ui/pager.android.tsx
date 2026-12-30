import { useEffect, useRef } from "react";
import { ScrollView } from "@expo/ui";
import { Box, HorizontalPager, type HorizontalPagerHandle } from "@expo/ui/jetpack-compose";
import { fillMaxSize, fillMaxWidth, weight } from "@expo/ui/jetpack-compose/modifiers";

import type { PagerProps } from "@/components/ui/pager";
import { useLargeText } from "@/hooks/use-large-text";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

export function Pager({ pages, index, onChange }: PagerProps) {
  const largeText = useLargeText();
  const reduceMotion = useReducedMotion();
  const pager = useRef<HorizontalPagerHandle>(null);
  const settled = useRef(index);

  useEffect(() => {
    if (settled.current === index) return;
    void (reduceMotion
      ? pager.current?.scrollToPage(index)
      : pager.current?.animateScrollToPage(index));
  }, [index, reduceMotion]);

  return (
    <HorizontalPager
      ref={pager}
      initialPage={index}
      onSettledPageChange={(page) => {
        settled.current = page;
        onChange(page);
      }}
      modifiers={[fillMaxWidth(), weight(1)]}
    >
      {pages.map(({ id, content }) => (
        <Box key={id} contentAlignment="center" modifiers={[fillMaxSize()]}>
          {largeText ? <ScrollView modifiers={[fillMaxWidth()]}>{content}</ScrollView> : content}
        </Box>
      ))}
    </HorizontalPager>
  );
}

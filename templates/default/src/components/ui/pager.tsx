import { type ReactNode } from "react";
import { TabView } from "@expo/ui/swift-ui";
import { animation, Animation, frame, tabViewStyle } from "@expo/ui/swift-ui/modifiers";

import { Duration, toSeconds } from "@/constants/ui";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

export type PagerProps = {
  pages: { id: string; content: ReactNode }[];
  index: number;
  onChange: (index: number) => void;
};

export function Pager({ pages, index, onChange }: PagerProps) {
  const reduceMotion = useReducedMotion();
  return (
    <TabView
      selection={pages[index]?.id}
      onSelectionChange={(next: string) => onChange(pages.findIndex(({ id }) => id === next))}
      modifiers={[
        frame({ maxWidth: Infinity, maxHeight: Infinity }),
        tabViewStyle({ type: "page", indexDisplayMode: "never" }),
        ...(reduceMotion
          ? []
          : [animation(Animation.smooth({ duration: toSeconds(Duration.normal) }), index)]),
      ]}
    >
      {pages.map(({ id, content }) => (
        <TabView.Tab key={id} value={id}>
          {content}
        </TabView.Tab>
      ))}
    </TabView>
  );
}

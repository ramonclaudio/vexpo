import { type ComponentProps } from "react";
import { Column } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";

import { ContentWidth } from "@/constants/layout";

export type ReadableColumnProps = ComponentProps<typeof Column>;

export function ReadableColumn({ style, modifiers = [], ...props }: ReadableColumnProps) {
  return (
    <Column
      {...props}
      style={{ ...style, width: "100%" }}
      modifiers={[frame({ maxWidth: ContentWidth }), frame({ maxWidth: Infinity }), ...modifiers]}
    />
  );
}

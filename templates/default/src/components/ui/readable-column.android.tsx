import { Column } from "@expo/ui";
import { useWindowDimensions } from "react-native";

import type { ReadableColumnProps } from "@/components/ui/readable-column";
import { ContentWidth } from "@/constants/layout";

export function ReadableColumn({ style, ...props }: ReadableColumnProps) {
  const { width } = useWindowDimensions();
  return (
    <Column alignment="center" style={{ width: "100%" }}>
      <Column
        {...props}
        style={{ ...style, width: width > ContentWidth ? ContentWidth : "100%" }}
      />
    </Column>
  );
}

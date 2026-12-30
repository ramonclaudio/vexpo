import { type ComponentProps } from "react";

import { Text } from "@/components/ui/text";

type TextProps = ComponentProps<typeof Text>;

export type TruncatedTextProps = Pick<
  TextProps,
  "size" | "weight" | "color" | "modifiers" | "children"
> & { lines: number };

export function TruncatedText({ lines, ...props }: TruncatedTextProps) {
  return <Text {...props} numberOfLines={lines} />;
}

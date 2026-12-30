import { type ComponentProps, type ReactNode } from "react";
import { Column } from "@expo/ui";

import { Text } from "@/components/ui/text";

export function LabeledField({
  label,
  children,
  modifiers,
}: {
  label: string;
  children: ReactNode;
  modifiers?: ComponentProps<typeof Column>["modifiers"];
}) {
  return (
    <Column spacing={6} style={{ width: "100%" }} modifiers={modifiers}>
      <Text size={17} weight="semibold">
        {label}
      </Text>
      {children}
    </Column>
  );
}

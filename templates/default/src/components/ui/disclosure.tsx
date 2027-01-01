import { Collapsible, Column } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";

import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";
import { fontFamily } from "@/lib/dynamic-font";

export type DisclosureProps = {
  label: string;
  children: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

export function Disclosure({ children, ...props }: DisclosureProps) {
  const colors = useColors();
  return (
    <Column
      style={{
        width: "100%",
        paddingHorizontal: 20,
        paddingVertical: 11,
        backgroundColor: colors.muted,
        borderRadius: 20,
      }}
    >
      <Collapsible
        {...props}
        labelStyle={{
          fontSize: 16,
          fontFamily: fontFamily({ weight: "medium" }),
          textAlign: "left",
        }}
      >
        <Text
          size={14}
          color={colors.mutedForeground}
          style={{ paddingTop: 8 }}
          modifiers={[frame({ maxWidth: Infinity, alignment: "leading" })]}
        >
          {children}
        </Text>
      </Collapsible>
    </Column>
  );
}

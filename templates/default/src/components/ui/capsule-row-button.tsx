import { Row } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";

import { Icon } from "@/components/ui/icon";
import { Pressable, type PressableProps } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { ButtonTokens } from "@/constants/layout";
import type { IconName } from "@/constants/material-icons";
import { useColors } from "@/hooks/use-theme";
import { grow } from "@/lib/modifiers";

export function CapsuleRowButton({
  label,
  systemImage,
  destructive = false,
  ...props
}: Pick<PressableProps, "onPress" | "hint" | "inputLabels" | "disabled"> & {
  label: string;
  systemImage: IconName;
  destructive?: boolean;
}) {
  const colors = useColors();
  const color = destructive ? colors.destructive : colors.foreground;
  return (
    <Pressable
      {...props}
      minHeight={ButtonTokens.height}
      style={{
        width: "100%",
        backgroundColor: colors.muted,
        borderRadius: ButtonTokens.height / 2,
      }}
    >
      <Row spacing={12} alignment="center" style={{ width: "100%", paddingHorizontal: 16 }}>
        <Icon name={systemImage} size={18} color={color} modifiers={[frame({ minWidth: 26 })]} />
        <Text size={16} weight="medium" color={color} modifiers={[grow]}>
          {label}
        </Text>
        {destructive ? null : (
          <Icon name="chevron.right" size={13} color={colors.mutedForeground} />
        )}
      </Row>
    </Pressable>
  );
}

import { Row } from "@expo/ui";
import { Switch } from "@expo/ui/jetpack-compose";
import { defaultMinSize, padding, toggleable } from "@expo/ui/jetpack-compose/modifiers";

import type { CapsuleToggleRowProps } from "@/components/ui/capsule-toggle-row";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ButtonTokens, TouchTarget } from "@/constants/layout";
import { useColors } from "@/hooks/use-theme";
import { grow } from "@/lib/modifiers";

export function CapsuleToggleRow({ systemImage, label, value, onChange }: CapsuleToggleRowProps) {
  const colors = useColors();
  return (
    <Row
      spacing={12}
      alignment="center"
      style={{
        width: "100%",
        backgroundColor: colors.muted,
        borderRadius: ButtonTokens.height / 2,
      }}
      modifiers={[
        toggleable(value, () => onChange(!value), { role: "switch" }),
        padding(16, 4, 16, 4),
      ]}
    >
      <Icon name={systemImage} size={18} />
      <Text size={16} weight="medium" color={colors.foreground} modifiers={[grow]}>
        {label}
      </Text>
      <Switch
        value={value}
        colors={{
          checkedThumbColor: colors.primaryForeground,
          checkedTrackColor: colors.primary,
          uncheckedThumbColor: colors.mutedForeground,
          uncheckedTrackColor: colors.background,
          uncheckedBorderColor: colors.mutedForeground,
        }}
        modifiers={[defaultMinSize({ minWidth: TouchTarget.min, minHeight: TouchTarget.min })]}
      />
    </Row>
  );
}

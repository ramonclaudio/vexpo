import { Row, Switch } from "@expo/ui";
import { foregroundStyle, tint } from "@expo/ui/swift-ui/modifiers";

import { Icon } from "@/components/ui/icon";
import { ButtonTokens } from "@/constants/layout";
import type { IconName } from "@/constants/material-icons";
import { useColors } from "@/hooks/use-theme";
import { dynamicFont } from "@/lib/dynamic-font";

export type CapsuleToggleRowProps = {
  systemImage: IconName;
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

export function CapsuleToggleRow({ systemImage, label, value, onChange }: CapsuleToggleRowProps) {
  const colors = useColors();
  return (
    <Row
      spacing={12}
      alignment="center"
      style={{
        width: "100%",
        paddingHorizontal: 16,
        paddingVertical: 11,
        backgroundColor: colors.muted,
        borderRadius: ButtonTokens.height / 2,
      }}
    >
      <Icon name={systemImage} size={18} />
      <Switch
        label={label}
        value={value}
        onValueChange={onChange}
        modifiers={[
          dynamicFont({ size: 16, weight: "medium" }),
          foregroundStyle(colors.foreground),
          tint(colors.primary),
        ]}
      />
    </Row>
  );
}

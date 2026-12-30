import { type ReactNode } from "react";
import { Column } from "@expo/ui";
import { accessibilityElement } from "@expo/ui/swift-ui/modifiers";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { IconName } from "@/constants/material-icons";
import { useColors } from "@/hooks/use-theme";

export type EmptyStateProps = {
  title: string;
  systemImage: IconName;
  description?: string;
  actions?: ReactNode;
};

export function EmptyState({ title, systemImage, description, actions }: EmptyStateProps) {
  const colors = useColors();
  return (
    <Column spacing={16} alignment="center" style={{ width: "100%", paddingVertical: 40 }}>
      <Column spacing={8} alignment="center" modifiers={[accessibilityElement("combine")]}>
        <Icon name={systemImage} size={48} color={colors.mutedForeground} />
        <Text size={22} weight="bold" align="center">
          {title}
        </Text>
        {description ? (
          <Text size={15} color={colors.mutedForeground} align="center">
            {description}
          </Text>
        ) : null}
      </Column>
      {actions}
    </Column>
  );
}

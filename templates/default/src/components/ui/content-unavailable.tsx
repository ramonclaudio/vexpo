import { Column } from "@expo/ui";
import { ContentUnavailableView } from "@expo/ui/swift-ui";
import { Platform } from "react-native";

import { EmptyState, type EmptyStateProps } from "@/components/ui/empty-state";

const NATIVE = Number.parseInt(String(Platform.Version), 10) >= 17;

export function ContentUnavailable({ actions, ...props }: EmptyStateProps) {
  if (!NATIVE) return <EmptyState {...props} actions={actions} />;
  return (
    <ContentUnavailableView
      {...props}
      actions={
        actions && (
          <Column spacing={12} style={{ width: 280 }}>
            {actions}
          </Column>
        )
      }
    />
  );
}

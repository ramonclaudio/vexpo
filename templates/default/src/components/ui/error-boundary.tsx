import { useEffect } from "react";
import { Observe } from "expo-observe";
import { useRouter, type ErrorBoundaryProps } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CenteredPlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { Icon } from "@/components/ui/icon";
import { Page } from "@/components/ui/page";
import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";
import { announce } from "@/lib/a11y";

export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    Observe.reportError(error);
    if (__DEV__) console.error("[ErrorBoundary]", error);
    announce("Error: something went wrong");
  }, [error]);

  return (
    <Page centered alignment="center" top={insets.top + 32}>
      <Icon name="exclamationmark.triangle" size={72} color={colors.destructive} />
      <Text header size={28} weight="bold" align="center">
        Something went wrong
      </Text>
      <Text size={16} color={colors.mutedForeground} align="center">
        Try again, or go back home.
      </Text>
      <ProminentButton label="Try Again" onPress={retry} />
      <CenteredPlainButton
        label="Go Home"
        size={16}
        weight="medium"
        onPress={() => router.replace("/")}
      />
    </Page>
  );
}

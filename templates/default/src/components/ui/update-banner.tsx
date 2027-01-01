import { useEffect } from "react";
import { accessibilityAddTraits } from "@expo/ui/swift-ui/modifiers";

import { Banner } from "@/components/ui/banner";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { useAppUpdates } from "@/hooks/use-updates";
import { TouchTarget } from "@/constants/layout";
import { useColors } from "@/hooks/use-theme";
import { announce } from "@/lib/a11y";

export function UpdateBanner() {
  const colors = useColors();
  const updates = useAppUpdates();

  const showProgress = updates.isDownloading;
  const showError = !!updates.downloadError && !updates.isDownloading;

  useEffect(() => {
    if (showError) announce("Update failed. Tap to retry.");
  }, [showError]);

  const tint = showError ? colors.destructive : colors.primary;
  const fg = showError ? colors.destructiveForeground : colors.primaryForeground;
  const pct =
    showProgress && updates.downloadProgress != null
      ? ` ${Math.round(updates.downloadProgress * 100)}%`
      : "";
  const label = showError ? "Update failed. Tap to retry." : `Downloading update${pct}`;

  const text = (
    <Text
      size={18}
      weight="bold"
      color={fg}
      align="center"
      style={{ paddingHorizontal: 16, paddingVertical: 8 }}
      modifiers={showProgress ? [accessibilityAddTraits(["updatesFrequently"])] : []}
    >
      {label}
    </Text>
  );

  return (
    <Banner edge="bottom" visible={showProgress || showError} color={tint} interactive={showError}>
      {showError ? (
        <Pressable
          minHeight={TouchTarget.min}
          label={label}
          hint="Re-attempts the update download"
          onPress={() => updates.downloadAndApply()}
        >
          {text}
        </Pressable>
      ) : (
        text
      )}
    </Banner>
  );
}

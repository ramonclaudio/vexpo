import { useEffect, useRef, useState } from "react";
import { useNetworkState } from "expo-network";

import { Banner } from "@/components/ui/banner";
import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";
import { announce } from "@/lib/a11y";

const OFFLINE_SETTLE_MS = 3000;

function useIsOffline(): boolean {
  const { isConnected, isInternetReachable } = useNetworkState();
  const probablyOffline = isConnected === false || isInternetReachable === false;
  const [settledOffline, setSettledOffline] = useState(false);

  useEffect(() => {
    if (!probablyOffline) return;
    const id = setTimeout(() => setSettledOffline(true), OFFLINE_SETTLE_MS);
    return () => {
      clearTimeout(id);
      setSettledOffline(false);
    };
  }, [probablyOffline]);

  return settledOffline;
}

export function OfflineBanner() {
  const colors = useColors();
  const isOffline = useIsOffline();

  const wasOffline = useRef(false);
  useEffect(() => {
    if (isOffline) announce("You're offline");
    else if (wasOffline.current) announce("Back online");
    wasOffline.current = isOffline;
  }, [isOffline]);

  return (
    <Banner edge="top" visible={isOffline} color={colors.destructive}>
      <Text
        size={18}
        weight="bold"
        color={colors.destructiveForeground}
        align="center"
        style={{ paddingHorizontal: 16, paddingVertical: 8 }}
      >
        You&apos;re offline
      </Text>
    </Banner>
  );
}

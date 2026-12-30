import { useEffect, useState } from "react";
import { NativeTabs } from "expo-router/native-tabs";
import { Platform, useWindowDimensions } from "react-native";

import { FontFamily } from "@/constants/layout";
import { TabIcons } from "@/lib/assets";
import { useColors } from "@/hooks/use-theme";

const isPhone = Platform.OS === "ios" && !Platform.isPad;

// Native tabs bug: the tab bar disappears when an iPhone Duo unfolds, and hiding it for a moment brings it back.
function useIsUnfolding() {
  const { width } = useWindowDimensions();
  const [settledWidth, setSettledWidth] = useState(width);
  useEffect(() => {
    const id = setTimeout(() => setSettledWidth(width), 100);
    return () => clearTimeout(id);
  }, [width]);
  return isPhone && width !== settledWidth;
}

export default function TabLayout() {
  const colors = useColors();
  const isUnfolding = useIsUnfolding();
  return (
    <NativeTabs
      hidden={isUnfolding}
      disableHiddenAnimation
      backgroundColor={colors.background}
      tintColor={colors.primary}
      indicatorColor={colors.muted}
      iconColor={{
        default: colors.mutedForeground,
        selected: colors.primary,
      }}
      labelStyle={{ fontFamily: FontFamily.medium }}
      sidebarAdaptable
      shadowColor={colors.border}
    >
      <NativeTabs.Trigger name="(home)" contentStyle={{ backgroundColor: colors.background }}>
        <NativeTabs.Trigger.Icon
          sf={{ default: "house", selected: "house.fill" }}
          src={TabIcons.home}
        />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings" contentStyle={{ backgroundColor: colors.background }}>
        <NativeTabs.Trigger.Icon
          sf={{ default: "gearshape", selected: "gearshape.fill" }}
          src={TabIcons.settings}
        />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="(search)"
        role="search"
        contentStyle={{ backgroundColor: colors.background }}
      >
        <NativeTabs.Trigger.Icon sf="magnifyingglass" src={TabIcons.search} />
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

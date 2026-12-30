import { type ReactNode } from "react";
import { useWindowDimensions, type ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Column, Host } from "@expo/ui";

import { BannerSurface } from "@/components/ui/banner-surface";
import { ContentWidth, isPad } from "@/constants/layout";

const MARGIN = 12;
const GAP = { top: isPad ? 60 : 4, bottom: 4 } as const;

export type BannerSurfaceProps = {
  edge: "top" | "bottom";
  visible: boolean;
  color: ColorValue;
  interactive?: boolean;
  children: ReactNode;
};

export function Banner({ children, ...props }: BannerSurfaceProps) {
  const { edge, visible, interactive = false } = props;
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const space = window.width - insets.left - insets.right;
  const width = Math.min(space - MARGIN * 2, ContentWidth);
  return (
    <Host
      matchContents={{ vertical: true }}
      ignoreSafeArea="all"
      pointerEvents={visible && interactive ? "auto" : "none"}
      accessibilityElementsHidden={!visible}
      style={{
        position: "absolute",
        [edge]: insets[edge] + GAP[edge],
        left: insets.left + (space - width) / 2,
        width,
      }}
    >
      <BannerSurface {...props}>
        <Column alignment="center" style={{ width: "100%" }}>
          {children}
        </Column>
      </BannerSurface>
    </Host>
  );
}

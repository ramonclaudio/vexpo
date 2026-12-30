import { isLiquidGlassAvailable } from "expo-glass-effect";
import { HStack } from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  background,
  frame,
  glassEffect,
  offset,
  opacity,
  shapes,
} from "@expo/ui/swift-ui/modifiers";

import type { BannerSurfaceProps } from "@/components/ui/banner";
import { Duration, toSeconds } from "@/constants/ui";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

const SLIDE = { top: -24, bottom: 24 } as const;

export function BannerSurface({
  edge,
  visible,
  color,
  interactive = false,
  children,
}: BannerSurfaceProps) {
  const reduceMotion = useReducedMotion();
  return (
    <HStack
      modifiers={[
        frame({ maxWidth: Infinity }),
        isLiquidGlassAvailable()
          ? glassEffect({ glass: { variant: "regular", interactive, tint: color } })
          : background(color, shapes.capsule()),
        opacity(visible ? 1 : 0),
        offset({ y: visible || reduceMotion ? 0 : SLIDE[edge] }),
        animation(Animation.easeOut({ duration: toSeconds(Duration.normal) }), visible),
      ]}
    >
      {children}
    </HStack>
  );
}

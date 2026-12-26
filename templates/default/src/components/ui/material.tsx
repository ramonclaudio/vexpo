import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  StyleSheet,
  View,
  type ColorValue,
  type ViewProps,
} from "react-native";
import { BlurView } from "expo-blur";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
  type GlassViewProps,
} from "expo-glass-effect";

import { Duration, toSeconds } from "@/constants/ui";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

const TINT_OVERLAY_OPACITY = 0.35;

function useReduceTransparency(): boolean {
  const [on, setOn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceTransparencyEnabled().then((value) => {
      if (!cancelled) setOn(value);
    });
    const sub = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setOn);
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  return on;
}

export function useGlassMaterial(): boolean {
  const reduceTransparency = useReduceTransparency();
  return !reduceTransparency && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
}

function useGlassAppearance(): GlassViewProps["glassEffectStyle"] {
  const reduceMotion = useReducedMotion();
  const [appeared, setAppeared] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setAppeared(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (reduceMotion) return "regular";
  if (!appeared) return "none";
  return { style: "regular", animate: true, animationDuration: toSeconds(Duration.normal) };
}

type MaterialProps = ViewProps & {
  tintColor: ColorValue;
  isInteractive?: boolean;
};

export function Material({
  children,
  tintColor,
  isInteractive = false,
  ...viewProps
}: MaterialProps) {
  const reduceTransparency = useReduceTransparency();
  const glassEffectStyle = useGlassAppearance();

  if (reduceTransparency) {
    return (
      <View {...viewProps} style={[viewProps.style, { backgroundColor: tintColor }]}>
        {children}
      </View>
    );
  }

  if (isLiquidGlassAvailable() && isGlassEffectAPIAvailable()) {
    return (
      <GlassView
        {...viewProps}
        glassEffectStyle={glassEffectStyle}
        tintColor={tintColor}
        isInteractive={isInteractive}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <BlurView {...viewProps} intensity={100} tint="systemChromeMaterial">
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: tintColor, opacity: TINT_OVERLAY_OPACITY },
        ]}
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no"
      />
      {children}
    </BlurView>
  );
}

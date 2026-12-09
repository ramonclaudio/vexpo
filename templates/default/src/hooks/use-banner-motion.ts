import {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  FadeOutDown,
  FadeOutUp,
  ReduceMotion,
  SlideInDown,
  SlideInUp,
  SlideOutDown,
  SlideOutUp,
} from "react-native-reanimated";

import { useGlassMaterial } from "@/components/ui/material";
import { Duration } from "@/constants/ui";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

const EASE_OUT = Easing.out(Easing.cubic);

const TOP = {
  entering: FadeInUp.duration(Duration.normal).easing(EASE_OUT).reduceMotion(ReduceMotion.Never),
  exiting: FadeOutUp.duration(Duration.fast).easing(EASE_OUT).reduceMotion(ReduceMotion.Never),
};

const BOTTOM = {
  entering: FadeInDown.duration(Duration.normal).easing(EASE_OUT).reduceMotion(ReduceMotion.Never),
  exiting: FadeOutDown.duration(Duration.fast).easing(EASE_OUT).reduceMotion(ReduceMotion.Never),
};

const REDUCED = {
  entering: FadeIn.duration(Duration.fast).reduceMotion(ReduceMotion.Never),
  exiting: FadeOut.duration(Duration.fast).reduceMotion(ReduceMotion.Never),
};

const GLASS_TOP = {
  entering: SlideInUp.duration(Duration.normal).easing(EASE_OUT).reduceMotion(ReduceMotion.Never),
  exiting: SlideOutUp.duration(Duration.fast).easing(EASE_OUT).reduceMotion(ReduceMotion.Never),
};

const GLASS_BOTTOM = {
  entering: SlideInDown.duration(Duration.normal).easing(EASE_OUT).reduceMotion(ReduceMotion.Never),
  exiting: SlideOutDown.duration(Duration.fast).easing(EASE_OUT).reduceMotion(ReduceMotion.Never),
};

const GLASS_REDUCED = { entering: undefined, exiting: undefined };

export function useBannerMotion(edge: "top" | "bottom") {
  const reduceMotion = useReducedMotion();
  const glass = useGlassMaterial();
  if (glass) {
    if (reduceMotion) return GLASS_REDUCED;
    return edge === "top" ? GLASS_TOP : GLASS_BOTTOM;
  }
  if (reduceMotion) return REDUCED;
  return edge === "top" ? TOP : BOTTOM;
}

import {
  AnimatedVisibility,
  EnterTransition,
  ExitTransition,
  Shape,
  Surface,
} from "@expo/ui/jetpack-compose";
import { fillMaxWidth, tween } from "@expo/ui/jetpack-compose/modifiers";

import type { BannerSurfaceProps } from "@/components/ui/banner";
import { Duration } from "@/constants/ui";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

const RADIUS = 999;
const SLIDE = { top: -1, bottom: 1 } as const;
const enter = { animationSpec: tween({ durationMillis: Duration.normal }) };
const exit = { animationSpec: tween({ durationMillis: Duration.fast }) };

export function BannerSurface({ edge, visible, color, children }: BannerSurfaceProps) {
  const reduceMotion = useReducedMotion();
  const fadeIn = EnterTransition.fadeIn(enter);
  const fadeOut = ExitTransition.fadeOut(exit);
  const from = SLIDE[edge];
  return (
    <AnimatedVisibility
      visible={visible}
      enterTransition={
        reduceMotion
          ? fadeIn
          : fadeIn.plus(EnterTransition.slideInVertically({ ...enter, initialOffsetY: from }))
      }
      exitTransition={
        reduceMotion
          ? fadeOut
          : fadeOut.plus(ExitTransition.slideOutVertically({ ...exit, targetOffsetY: from }))
      }
      modifiers={[fillMaxWidth()]}
    >
      <Surface
        color={color}
        shape={Shape.RoundedCorner({
          cornerRadii: { topStart: RADIUS, topEnd: RADIUS, bottomStart: RADIUS, bottomEnd: RADIUS },
        })}
        modifiers={[fillMaxWidth()]}
      >
        {children}
      </Surface>
    </AnimatedVisibility>
  );
}

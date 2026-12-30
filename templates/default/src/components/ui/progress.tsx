import { ProgressView } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  accessibilityValue,
  animation,
  Animation,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";

import { Duration, toSeconds } from "@/constants/ui";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

export const Spinner = ({ label }: { label: string }) => (
  <ProgressView modifiers={[progressViewStyle("circular"), accessibilityLabel(label)]} />
);

export function StepProgress({ step, count }: { step: number; count: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <ProgressView
      value={(step + 1) / count}
      modifiers={[
        progressViewStyle("linear"),
        ...(reduceMotion
          ? []
          : [animation(Animation.smooth({ duration: toSeconds(Duration.normal) }), step)]),
        accessibilityLabel("Onboarding progress"),
        accessibilityValue(`Step ${step + 1} of ${count}`),
      ]}
    />
  );
}

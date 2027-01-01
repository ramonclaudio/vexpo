import { CircularProgressIndicator, LinearProgressIndicator } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, semantics } from "@expo/ui/jetpack-compose/modifiers";

import { useColors } from "@/hooks/use-theme";

export function Spinner({ label }: { label: string }) {
  const colors = useColors();
  return (
    <CircularProgressIndicator
      color={colors.mutedForeground}
      modifiers={[semantics({ contentDescription: label })]}
    />
  );
}

export function StepProgress({ step, count }: { step: number; count: number }) {
  const colors = useColors();
  return (
    <LinearProgressIndicator
      progress={(step + 1) / count}
      color={colors.primary}
      trackColor={colors.muted}
      modifiers={[
        fillMaxWidth(),
        semantics({ contentDescription: `Onboarding progress, step ${step + 1} of ${count}` }),
      ]}
    />
  );
}

import { useState } from "react";
import { Column, Spacer } from "@expo/ui";
import { clipped, frame, opacity, scaleEffect } from "@expo/ui/swift-ui/modifiers";
import BrandIcon from "@/components/ui/brand-icon";
import { PlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { Icon } from "@/components/ui/icon";
import { Pager } from "@/components/ui/pager";
import { StepProgress } from "@/components/ui/progress";
import { Text } from "@/components/ui/text";
import { ButtonTokens } from "@/constants/layout";
import type { IconName } from "@/constants/material-icons";

import { announce } from "@/lib/a11y";
import { haptics } from "@/lib/haptics";
import { accessibilityHidden } from "@/lib/modifiers";
import { Screen } from "@/components/ui/page";
import { ReadableColumn } from "@/components/ui/readable-column";
import { BackHandler } from "@/components/ui/back-handler";
import { useColors } from "@/hooks/use-theme";
import { useOnboarding } from "@/hooks/use-onboarding";
import { useEdgeInsets } from "@/hooks/use-edge-insets";

type WelcomeStep = { id: string; title: string; subtitle: string } & (
  { brand: true } | { icon: IconName }
);

const STEPS: readonly WelcomeStep[] = [
  { id: "welcome", brand: true, title: "Welcome", subtitle: "Your new app starts here." },
  {
    id: "built",
    icon: "hammer.fill",
    title: "Built with Expo",
    subtitle: "Native screens, written in TypeScript.",
  },
  {
    id: "backend",
    icon: "bolt.fill",
    title: "Backed by Convex",
    subtitle: "Your data updates live on every device.",
  },
  {
    id: "accounts",
    icon: "person.badge.key.fill",
    title: "Sign-in that works",
    subtitle: "Better Auth for accounts, Resend for email.",
  },
  {
    id: "ready",
    icon: "paperplane.fill",
    title: "Ready to ship",
    subtitle: "Expo Services build it and get it to people.",
  },
];

function StepPage({ step }: { step: WelcomeStep }) {
  const colors = useColors();
  return (
    <Column
      spacing={20}
      alignment="center"
      style={{ paddingHorizontal: 24 }}
      modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity })]}
    >
      <Spacer flexible />
      {"brand" in step ? (
        <BrandIcon size={96} />
      ) : (
        <Column alignment="center">
          <Icon
            name={step.icon}
            size={48}
            color={colors.primary}
            style={{ width: 80, height: 80 }}
          />
          {/* Expo bug: graphicsLayer can't flip this on Android. expo/expo#55781 */}
          {process.env.EXPO_OS === "ios" ? (
            <Icon
              name={step.icon}
              size={48}
              color={colors.primary}
              modifiers={[
                scaleEffect({ x: 1, y: -1 }),
                opacity(0.12),
                frame({ width: 80, height: 28, alignment: "top" }),
                clipped(),
              ]}
            />
          ) : null}
        </Column>
      )}
      <Text header size={34} weight="bold" letterSpacing={-0.5} align="center">
        {step.title}
      </Text>
      <Text size={17} color={colors.mutedForeground} align="center">
        {step.subtitle}
      </Text>
      <Spacer flexible />
    </Column>
  );
}

export default function WelcomeScreen() {
  const [step, setStep] = useState(0);
  const { markSeen } = useOnboarding();
  const insets = useEdgeInsets();

  const handleContinue = () => {
    haptics.medium();
    markSeen();
  };

  const goTo = (idx: number) => {
    const next = STEPS[idx];
    if (!next || idx === step) return;
    haptics.selection();
    setStep(idx);
    announce(`${next.title}. ${next.subtitle}`);
  };

  const isLast = step === STEPS.length - 1;

  return (
    <Screen>
      <BackHandler enabled={step > 0} onBack={() => goTo(step - 1)} />
      <Column style={{ width: "100%" }}>
        <ReadableColumn style={{ paddingHorizontal: 24, paddingTop: insets.top + 24 }}>
          <StepProgress step={step} count={STEPS.length} />
        </ReadableColumn>

        <Pager
          index={step}
          onChange={goTo}
          pages={STEPS.map((s) => ({ id: s.id, content: <StepPage key={s.id} step={s} /> }))}
        />

        <ReadableColumn
          spacing={12}
          alignment="center"
          style={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 24 }}
        >
          <ProminentButton
            label={isLast ? "Get started" : "Next"}
            onPress={isLast ? handleContinue : () => goTo(step + 1)}
          />
          <PlainButton
            label="Skip"
            size={ButtonTokens.fontSize}
            weight={ButtonTokens.secondaryFontWeight}
            disabled={isLast}
            style={{ opacity: isLast ? 0 : 1 }}
            modifiers={[accessibilityHidden(isLast)]}
            onPress={handleContinue}
          />
        </ReadableColumn>
      </Column>
    </Screen>
  );
}

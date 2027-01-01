import { useState } from "react";
import {
  Host,
  VStack,
  Spacer,
  Text,
  Button,
  Image,
  ProgressView,
  TabView,
} from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  foregroundStyle,
  buttonStyle,
  contentShape,
  clipped,
  multilineTextAlignment,
  opacity,
  disabled,
  progressViewStyle,
  frame,
  padding,
  shapes,
  kerning,
  scaleEffect,
  accessibilityAddTraits,
  accessibilityHidden,
  accessibilityLabel,
  accessibilityValue,
  tabViewStyle,
  dynamicTypeSize,
} from "@expo/ui/swift-ui/modifiers";
import type { SFSymbol } from "sf-symbols-typescript";
import { useDynamicFont } from "@/lib/dynamic-font";
import { ButtonTokens, TouchTarget } from "@/constants/layout";
import { DynamicType, Duration, toSeconds } from "@/constants/ui";
import BrandIcon from "@/components/ui/brand-icon";
import { ProminentButton } from "@/components/ui/capsule-button";
import { readableWidth } from "@/components/ui/page";

import { announce } from "@/lib/a11y";
import { haptics } from "@/lib/haptics";
import { Colors } from "@/constants/theme";
import { useOnboarding } from "@/hooks/use-onboarding";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

type WelcomeStep = { id: string; title: string; subtitle: string } & (
  | { brand: true }
  | { icon: SFSymbol }
);

const STEPS: readonly WelcomeStep[] = [
  { id: "welcome", brand: true, title: "Welcome", subtitle: "Your new app starts here." },
  {
    id: "built",
    icon: "hammer.fill",
    title: "Built with Expo",
    subtitle: "SwiftUI screens, written in TypeScript.",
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

export default function WelcomeScreen() {
  const dfont = useDynamicFont();
  const [step, setStep] = useState(0);
  const { markSeen } = useOnboarding();
  const reduceMotion = useReducedMotion();

  const handleContinue = () => {
    haptics.medium();
    markSeen();
  };

  const goTo = (idx: number) => {
    const next = STEPS[idx];
    if (!next) return;
    haptics.selection();
    setStep(idx);
    announce(`${next.title}. ${next.subtitle}`);
  };

  const handleNext = () => goTo(step + 1);

  const handlePageChange = (nextID: string) => {
    const idx = STEPS.findIndex((s) => s.id === nextID);
    if (idx === step) return;
    goTo(idx);
  };

  const isLast = step === STEPS.length - 1;

  return (
    <Host seedColor={Colors.primary} style={{ flex: 1 }}>
      <VStack spacing={0}>
        <VStack spacing={12} modifiers={[padding({ horizontal: 24, top: 24 }), ...readableWidth]}>
          <ProgressView
            value={(step + 1) / STEPS.length}
            modifiers={[
              progressViewStyle("linear"),
              ...(reduceMotion
                ? []
                : [animation(Animation.smooth({ duration: toSeconds(Duration.normal) }), step)]),
              accessibilityLabel("Onboarding progress"),
              accessibilityValue(`Step ${step + 1} of ${STEPS.length}`),
            ]}
          />
        </VStack>

        <TabView
          selection={STEPS[step]?.id}
          onSelectionChange={handlePageChange}
          modifiers={[
            frame({ maxWidth: Infinity, maxHeight: Infinity }),
            tabViewStyle({ type: "page", indexDisplayMode: "never" }),
            ...(reduceMotion
              ? []
              : [animation(Animation.smooth({ duration: toSeconds(Duration.normal) }), step)]),
          ]}
        >
          {STEPS.map((s) => (
            <TabView.Tab key={s.id} value={s.id}>
              <VStack
                spacing={20}
                alignment="center"
                modifiers={[
                  frame({ maxWidth: Infinity, maxHeight: Infinity }),
                  padding({ horizontal: 24 }),
                ]}
              >
                <Spacer />
                {"brand" in s ? (
                  <BrandIcon size={96} />
                ) : (
                  <VStack spacing={0} modifiers={[accessibilityHidden(true)]}>
                    <Image
                      systemName={s.icon}
                      color={Colors.primary}
                      modifiers={[
                        frame({ width: 80, height: 80 }),
                        dfont({ size: 48 }),
                        dynamicTypeSize({ max: DynamicType.control }),
                      ]}
                    />
                    <Image
                      systemName={s.icon}
                      color={Colors.primary}
                      modifiers={[
                        dfont({ size: 48 }),
                        dynamicTypeSize({ max: DynamicType.control }),
                        scaleEffect({ x: 1, y: -1 }),
                        opacity(0.12),
                        frame({ width: 80, height: 28, alignment: "top" }),
                        clipped(),
                      ]}
                    />
                  </VStack>
                )}
                <Text
                  modifiers={[
                    dfont({ size: 34, weight: "bold" }),
                    kerning(-0.5),
                    multilineTextAlignment("center"),
                    accessibilityAddTraits(["isHeader"]),
                  ]}
                >
                  {s.title}
                </Text>
                <Text
                  modifiers={[
                    dfont({ size: 17 }),
                    foregroundStyle(Colors.mutedForeground),
                    multilineTextAlignment("center"),
                  ]}
                >
                  {s.subtitle}
                </Text>
                <Spacer />
              </VStack>
            </TabView.Tab>
          ))}
        </TabView>

        <VStack spacing={12} modifiers={[padding({ horizontal: 24, bottom: 24 }), ...readableWidth]}>
          <ProminentButton
            label={isLast ? "Get started" : "Next"}
            onPress={isLast ? handleContinue : handleNext}
          />
          <Button
            label="Skip"
            modifiers={[
              buttonStyle("plain"),
              dfont({ size: ButtonTokens.fontSize, weight: ButtonTokens.secondaryFontWeight }),
              foregroundStyle(Colors.mutedForeground),
              frame({ minHeight: TouchTarget.min }),
              contentShape(shapes.rectangle()),
              opacity(isLast ? 0 : 1),
              disabled(isLast),
              accessibilityHidden(isLast),
            ]}
            onPress={handleContinue}
          />
        </VStack>
      </VStack>
    </Host>
  );
}

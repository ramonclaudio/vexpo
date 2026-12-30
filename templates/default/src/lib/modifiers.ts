import { defaultMinSize, semantics, weight } from "@expo/ui/jetpack-compose/modifiers";
import {
  accessibilityHidden as swiftUIHidden,
  accessibilityLabel as swiftUILabel,
  frame,
  lineLimit,
} from "@expo/ui/swift-ui/modifiers";

const isAndroid = process.env.EXPO_OS === "android";

export const grow = isAndroid ? weight(1) : frame({ maxWidth: Infinity, alignment: "leading" });

export const lines = (min: number, max: number) =>
  isAndroid ? defaultMinSize({ minHeight: min * 21 }) : lineLimit({ min, max });

export const accessibilityLabel = (label: string) =>
  isAndroid ? semantics({ contentDescription: label }) : swiftUILabel(label);

export const accessibilityHidden = (hidden: boolean) =>
  isAndroid ? semantics({ hideFromAccessibility: hidden }) : swiftUIHidden(hidden);

import { font } from "@expo/ui/swift-ui/modifiers";

import { FontFamily } from "@/constants/layout";

type TextStyle = NonNullable<Parameters<typeof font>[0]["textStyle"]>;

const GEIST = {
  regular: FontFamily.regular,
  medium: FontFamily.medium,
  semibold: FontFamily.semiBold,
  bold: FontFamily.bold,
} as const;

const TEXT_STYLE_STEPS: [number, TextStyle][] = [
  [31, "largeTitle"],
  [26, "title"],
  [21, "title2"],
  [18, "title3"],
  [17, "body"],
  [16, "callout"],
  [15, "subheadline"],
  [13, "footnote"],
  [12, "caption"],
];

export type FontOptions = { size: number; weight?: keyof typeof GEIST; mono?: boolean };

export function fontFamily({ weight = "regular", mono = false }: Omit<FontOptions, "size">) {
  return mono ? FontFamily.mono : GEIST[weight];
}

export function dynamicFont({ size, weight, mono }: FontOptions) {
  return font({
    size,
    weight,
    family: fontFamily({ weight, mono }),
    textStyle: TEXT_STYLE_STEPS.find(([min]) => size >= min)?.[1] ?? "caption2",
  });
}

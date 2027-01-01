import { Platform } from "react-native";

export const isPad = Platform.OS === "ios" && Platform.isPad;

export const ContentWidth = 680;

export const TouchTarget = {
  min: process.env.EXPO_OS === "android" ? 48 : 44,
} as const;

export const ButtonTokens = {
  height: 50,
  fontSize: 17,
  fontWeight: "semibold",
  secondaryFontWeight: "medium",
} as const;

export const FontFamily = {
  regular: "Geist-Regular",
  medium: "Geist-Medium",
  semiBold: "Geist-SemiBold",
  bold: "Geist-Bold",
  mono: "GeistMono-Regular",
} as const;

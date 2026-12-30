import { Appearance, useColorScheme as useRNColorScheme } from "react-native";

import { DynamicColors, SchemeColors, type ThemeColors } from "@/constants/theme";
import { createStorage, isOneOf, useStore } from "@/lib/storage";

const THEME_MODES = ["light", "dark", "system"] as const;
type ThemeMode = (typeof THEME_MODES)[number];

const store = createStorage<ThemeMode>("pref.theme.mode", "system", isOneOf(...THEME_MODES));

function applyToWindow(mode: ThemeMode) {
  Appearance.setColorScheme(mode === "system" ? "auto" : mode);
}

applyToWindow(store.get());

function setTheme(mode: ThemeMode) {
  store.set(mode);
  applyToWindow(mode);
}

export function useColorScheme(): "light" | "dark" {
  const mode = useStore(store);
  const systemScheme = useRNColorScheme();
  if (mode === "system") return systemScheme === "dark" ? "dark" : "light";
  return mode;
}

export function useColors(): ThemeColors {
  const scheme = useColorScheme();
  return DynamicColors ?? SchemeColors[scheme];
}

export function useThemeMode(): {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
} {
  const mode = useStore(store);
  return { mode, setMode: setTheme };
}

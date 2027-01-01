import { useSyncExternalStore } from "react";
import { AccessibilityInfo } from "react-native";

let systemReducesMotion = false;
const listeners = new Set<() => void>();

function update(enabled: boolean) {
  systemReducesMotion = enabled;
  listeners.forEach((listener) => listener());
}

AccessibilityInfo.isReduceMotionEnabled().then(update, () => {});
AccessibilityInfo.addEventListener("reduceMotionChanged", update);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => systemReducesMotion);
}

import { createStorage, isBoolean, isOneOf, useStore } from "@/lib/storage";

const REDUCE_MOTION_PREFS = ["system", "always", "never"] as const;
type ReduceMotionPref = (typeof REDUCE_MOTION_PREFS)[number];

export const hapticsStore = createStorage("pref.hapticsEnabled", true, isBoolean);
const reduceMotionStore = createStorage<ReduceMotionPref>(
  "pref.reduceMotion",
  "system",
  isOneOf(...REDUCE_MOTION_PREFS),
);

export function useHapticsEnabled(): [boolean, (v: boolean) => void] {
  return [useStore(hapticsStore), hapticsStore.set];
}

export function useReduceMotionPref(): [ReduceMotionPref, (v: ReduceMotionPref) => void] {
  return [useStore(reduceMotionStore), reduceMotionStore.set];
}

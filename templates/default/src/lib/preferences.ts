import { createStorage, isBoolean, useStore } from "@/lib/storage";

export const hapticsStore = createStorage("pref.hapticsEnabled", true, isBoolean);

export function useHapticsEnabled(): [boolean, (v: boolean) => void] {
  return [useStore(hapticsStore), hapticsStore.set];
}

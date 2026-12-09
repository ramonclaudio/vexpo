import { useSyncExternalStore } from "react";
import { Observe } from "expo-observe";

import { createStorage, isBoolean, useStore } from "@/lib/storage";

export type ConsentResult = "applied" | "next-launch" | "failed";

const isChoice = (value: unknown): value is boolean | null => value === null || isBoolean(value);

const consentStore = createStorage<boolean | null>("pref.shareDiagnostics", null, isChoice);

let revokedThisLaunch = false;
const revokedListeners = new Set<() => void>();

function markRevoked(): void {
  if (revokedThisLaunch) return;
  revokedThisLaunch = true;
  revokedListeners.forEach((fn) => fn());
}

function subscribeRevoked(listener: () => void) {
  revokedListeners.add(listener);
  return () => {
    revokedListeners.delete(listener);
  };
}

const getRevoked = () => revokedThisLaunch;

export function useDiagnosticsRevokedThisLaunch(): boolean {
  return useSyncExternalStore(subscribeRevoked, getRevoked, getRevoked);
}

const toConsent = (on: boolean) => (on ? "granted" : "not-granted");

export function applyStoredConsent(): void {
  const choice = consentStore.get();
  if (choice === null) return;
  Observe.setConsent(toConsent(choice)).catch(() => {});
}

export function useShareDiagnostics(): boolean {
  return useStore(consentStore) ?? true;
}

export async function setShareDiagnostics(on: boolean): Promise<ConsentResult> {
  const previous = consentStore.get();
  consentStore.set(on);
  try {
    await Observe.setConsent(toConsent(on));
  } catch {
    consentStore.set(previous);
    return "failed";
  }
  if (!on) {
    markRevoked();
    return "applied";
  }
  return revokedThisLaunch ? "next-launch" : "applied";
}

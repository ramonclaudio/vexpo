import { useEffect, useEffectEvent } from "react";
import { AppState } from "react-native";
import {
  checkForUpdateAsync,
  fetchUpdateAsync,
  isEnabled,
  reloadAsync,
  useUpdates,
  type ReloadScreenOptions,
} from "expo-updates";

import { useColorScheme } from "@/hooks/use-theme";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

type UpdatesState = ReturnType<typeof useUpdates>;

const NOOP_STATE: UpdatesState = {
  currentlyRunning: {
    isEmbeddedLaunch: true,
    isEmergencyLaunch: false,
    emergencyLaunchReason: null,
  },
  isStartupProcedureRunning: false,
  isUpdateAvailable: false,
  isUpdatePending: false,
  isChecking: false,
  isDownloading: false,
  isRestarting: false,
  restartCount: 0,
};

function reloadScreenOptions(scheme: "light" | "dark", reduceMotion: boolean): ReloadScreenOptions {
  const dark = scheme === "dark";
  return {
    backgroundColor: dark ? "#0A0A0A" : "#FFFFFF",
    fade: !reduceMotion,
    spinner: { color: dark ? "#FFFFFF" : "#0E0E0E", enabled: true, size: "medium" },
  };
}

function fetchIfAvailable() {
  checkForUpdateAsync().then(
    (result) => {
      if (result.isAvailable || result.isRollBackToEmbedded) fetchUpdateAsync().catch(() => {});
    },
    () => {},
  );
}

export function useAppUpdates() {
  const enabled = isEnabled && !__DEV__;
  const live = useUpdates();
  const scheme = useColorScheme();
  const reduceMotion = useReducedMotion();
  const state = enabled ? live : NOOP_STATE;

  const onForeground = useEffectEvent(() => {
    if (!state.isUpdatePending && !state.isDownloading && !state.isChecking) fetchIfAvailable();
  });

  useEffect(() => {
    if (!enabled) return;
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") onForeground();
    });
    return () => subscription.remove();
  }, [enabled]);

  const downloadAndApply = () => {
    if (!enabled || state.isDownloading) return;
    const options = reloadScreenOptions(scheme, reduceMotion);
    fetchUpdateAsync().then(
      (result) => {
        if (result.isNew || result.isRollBackToEmbedded) {
          reloadAsync({ reloadScreenOptions: options }).catch(() => {});
        }
      },
      () => {},
    );
  };

  return { ...state, downloadAndApply };
}

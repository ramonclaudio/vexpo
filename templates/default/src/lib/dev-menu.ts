import * as DevClient from "expo-dev-client";
import * as SecureStore from "expo-secure-store";
import * as Clipboard from "expo-clipboard";

import { authClient, storagePrefix } from "@/lib/auth-client";

const COPY_EXPIRY_MS = 2 * 60 * 1000;

async function copyAuthSessionId() {
  try {
    const res = await authClient.getSession();
    const id = res?.data?.session?.id;
    if (!id) {
      console.log("[DevMenu] No active auth session");
      return;
    }
    await Clipboard.setStringAsync(id, {
      ios: { localOnly: true, expiresAt: new Date(Date.now() + COPY_EXPIRY_MS) },
    });
    console.log("[DevMenu] Auth session ID copied:", id);
  } catch (err) {
    console.log("[DevMenu] Failed to copy session ID:", err);
  }
}

function showPublicEnv() {
  const keys = Object.keys(process.env).filter((k) => k.startsWith("EXPO_PUBLIC_"));
  const snapshot: Record<string, string | undefined> = {};
  for (const k of keys) snapshot[k] = process.env[k];
  console.log("[DevMenu] EXPO_PUBLIC_* env:", snapshot);
}

// The auth cookie and session live in SecureStore, preferences and onboarding in localStorage.
async function deleteStoredValue(key: string) {
  for (const prefix of [key, `${key}.0`, `${key}.1`]) {
    for (let i = 0; SecureStore.getItem(`${prefix}.${i}`) !== null; i++) {
      await SecureStore.deleteItemAsync(`${prefix}.${i}`);
    }
  }
  await SecureStore.deleteItemAsync(key);
}

async function resetAppData() {
  await Promise.all([
    deleteStoredValue(`${storagePrefix}_cookie`),
    deleteStoredValue(`${storagePrefix}_session_data`),
  ]).catch(() => {});
  localStorage.clear();
  console.log("[DevMenu] App data reset. Reload to start fresh");
}

export function registerDevMenuItems() {
  if (!__DEV__) return;

  DevClient.registerDevMenuItems([
    {
      name: "Reset App Data",
      callback: () => {
        void resetAppData();
      },
    },
    {
      name: "Copy Auth Session ID",
      callback: () => {
        void copyAuthSessionId();
      },
      shouldCollapse: true,
    },
    {
      name: "Show Env",
      callback: showPublicEnv,
      shouldCollapse: true,
    },
  ]);
}

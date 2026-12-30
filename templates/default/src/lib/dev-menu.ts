import * as DevClient from "expo-dev-client";
import { Observe } from "expo-observe";
import * as SecureStore from "expo-secure-store";

import { storagePrefix } from "@/lib/auth-client";
import { clearStorage } from "@/lib/storage";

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
  clearStorage();
  await Observe.setConsent("granted").catch(() => {});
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
  ]);
}

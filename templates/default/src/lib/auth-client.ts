import { expoClient } from "@better-auth/expo/client";
import { convexClient } from "@convex-dev/better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { anonymousClient, emailOTPClient, usernameClient } from "better-auth/client/plugins";
import Constants from "expo-constants";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import * as SecureStore from "expo-secure-store";

import { env } from "./env";
import { haptics } from "./haptics";

const rawScheme = Constants.expoConfig?.scheme;
const scheme = Array.isArray(rawScheme) ? rawScheme[0] : rawScheme;
export const storagePrefix = scheme ?? "better-auth";

const deviceOnly: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const authStorage = {
  getItem: SecureStore.getItem,
  getItemAsync: SecureStore.getItemAsync,
  setItem: (key: string, value: string) => SecureStore.setItem(key, value, deviceOnly),
  setItemAsync: (key: string, value: string) => SecureStore.setItemAsync(key, value, deviceOnly),
};

export const authClient = createAuthClient({
  baseURL: env.convexSiteUrl,
  plugins: [
    convexClient(),
    anonymousClient(),
    usernameClient(),
    emailOTPClient(),
    expoClient({ scheme, storagePrefix, storage: authStorage }),
  ],
});

export async function guestCookieHeaders(): Promise<Record<string, string> | undefined> {
  const cookie = await authClient.getCookie();
  if (!cookie || !scheme) return undefined;
  return { cookie, "expo-origin": Linking.createURL("", { scheme }) };
}

export async function endSession() {
  await authClient.signOut().catch(() => {});
  await Promise.all([Image.clearDiskCache(), Image.clearMemoryCache()]).catch(() => {});
}

export async function signOut() {
  haptics.medium();
  await endSession();
}

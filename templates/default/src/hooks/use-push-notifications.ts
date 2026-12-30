import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import Constants from "expo-constants";
import {
  AndroidImportance,
  clearLastNotificationResponse,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  useLastNotificationResponse,
} from "expo-notifications";
import { useRouter, type Href } from "expo-router";

import { api } from "@/convex/_generated/api";
import { PUSH_CHANNEL } from "@/convex/constants";
import { fail } from "@/lib/form-result";
import { createStorage, isBoolean, useStore } from "@/lib/storage";

const config = Constants.expoConfig;
const projectId = (config?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;

export const canReceivePush =
  !!projectId && (process.env.EXPO_OS === "ios" || !!config?.android?.googleServicesFile);

const signInAlertsStore = createStorage("pref.signInAlerts", false, isBoolean);

async function allowNotifications(): Promise<boolean> {
  if (process.env.EXPO_OS === "android") {
    await setNotificationChannelAsync(PUSH_CHANNEL, {
      name: "Account",
      importance: AndroidImportance.HIGH,
    });
  }
  const { granted } = await requestPermissionsAsync();
  return granted;
}

async function getPushToken(): Promise<string> {
  const { data } = await getExpoPushTokenAsync({ projectId });
  return data;
}

export function useSignInAlerts() {
  const isOn = useStore(signInAlertsStore);
  const saveDevice = useMutation(api.push.saveDevice);
  const removeDevice = useMutation(api.push.removeDevice);
  const [changingTo, setChangingTo] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setIsOn = async (next: boolean) => {
    if (changingTo !== null) return;
    setError(null);
    setChangingTo(next);
    try {
      if (!next) {
        await removeDevice({});
        signInAlertsStore.set(false);
      } else if (await allowNotifications()) {
        await saveDevice({ token: await getPushToken() });
        signInAlertsStore.set(true);
      } else {
        setError(
          fail("Notifications are off for this app. Turn them on in your phone's settings.").error,
        );
      }
    } catch {
      setError(fail("Couldn't change sign-in alerts. Please try again.").error);
    }
    setChangingTo(null);
  };

  return { isOn: changingTo ?? isOn, setIsOn, error };
}

export function usePushNotifications(ready: boolean): void {
  const router = useRouter();
  const isOn = useStore(signInAlertsStore);
  const hasDevice = useQuery(api.push.hasDevice, ready && isOn ? {} : "skip");
  const saveDevice = useMutation(api.push.saveDevice);
  const removeDevice = useMutation(api.push.removeDevice);
  const response = useLastNotificationResponse();

  useEffect(() => {
    if (typeof hasDevice !== "boolean") return;
    const refresh = async () => {
      const { granted } = await getPermissionsAsync();
      if (granted) {
        await saveDevice({ token: await getPushToken() });
      } else {
        await removeDevice({});
        signInAlertsStore.set(false);
      }
    };
    refresh().catch(() => {});
  }, [hasDevice, saveDevice, removeDevice]);

  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (!ready || typeof url !== "string") return;
    clearLastNotificationResponse();
    router.navigate(url as Href);
  }, [ready, response, router]);
}

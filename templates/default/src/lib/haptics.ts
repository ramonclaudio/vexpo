import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

import { hapticsStore } from "@/lib/preferences";

const { AndroidHaptics, ImpactFeedbackStyle, NotificationFeedbackType } = Haptics;

const isAndroid = Platform.OS === "android";
const hasConfirmAndReject = isAndroid && Number(Platform.Version) >= 30;

const play = (android: Haptics.AndroidHaptics, ios: () => Promise<void>) => () => {
  if (!hapticsStore.get()) return Promise.resolve();
  return isAndroid ? Haptics.performAndroidHapticsAsync(android) : ios();
};

export const haptics = {
  selection: play(AndroidHaptics.Clock_Tick, () => Haptics.selectionAsync()),
  medium: play(AndroidHaptics.Context_Click, () => Haptics.impactAsync(ImpactFeedbackStyle.Medium)),
  success: play(hasConfirmAndReject ? AndroidHaptics.Confirm : AndroidHaptics.Virtual_Key, () =>
    Haptics.notificationAsync(NotificationFeedbackType.Success),
  ),
  warning: play(AndroidHaptics.Long_Press, () =>
    Haptics.notificationAsync(NotificationFeedbackType.Warning),
  ),
  error: play(hasConfirmAndReject ? AndroidHaptics.Reject : AndroidHaptics.Long_Press, () =>
    Haptics.notificationAsync(NotificationFeedbackType.Error),
  ),
};

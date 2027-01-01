import { useEffect } from "react";
import { useQuery } from "convex/react";
import { File } from "expo-file-system";
import { createURL } from "expo-linking";
import { widgetsDirectory } from "expo-widgets";

import { api } from "@/convex/_generated/api";
import StatusWidget from "@/widgets/status-widget";
import { useAuthStatus } from "@/hooks/use-auth-status";

const openApp = process.env.EXPO_OS === "android" ? { url: createURL("/") } : {};

const SIGNED_OUT = { headline: "Signed out", detail: "Tap to sign in", ...openApp };

let savedAvatarUrl: string | null = null;
let downloadCount = 0;

function avatarFile(): File | null {
  return widgetsDirectory ? new File(widgetsDirectory, "avatar") : null;
}

function discard(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {}
}

async function saveAvatar(url: string, signal: AbortSignal): Promise<string | null> {
  const file = avatarFile();
  if (!file) return null;
  if (savedAvatarUrl === url && file.exists) return file.uri;
  downloadCount += 1;
  const download = new File(widgetsDirectory, `avatar-${downloadCount}`);
  try {
    await File.downloadFileAsync(url, download, { idempotent: true, signal });
    if (signal.aborted) throw signal.reason;
    download.moveSync(file, { overwrite: true });
  } catch {
    discard(download);
    return null;
  }
  savedAvatarUrl = url;
  return file.uri;
}

function deleteAvatar(): void {
  savedAvatarUrl = null;
  const file = avatarFile();
  try {
    if (file?.exists) file.delete();
  } catch {}
}

export function useWidgetSync(): void {
  const { isPending, isAuthenticated, hasAccount, name } = useAuthStatus();
  const me = useQuery(api.users.getMe, isAuthenticated ? {} : "skip");
  const meLoaded = me !== undefined;
  const avatarUrl = me?.avatarUrl ?? null;

  useEffect(() => {
    if (isPending) return;
    if (!isAuthenticated) {
      deleteAvatar();
      StatusWidget.updateSnapshot(SIGNED_OUT);
      return;
    }
    if (!meLoaded) return;
    const base = hasAccount
      ? { headline: name || "Signed in", detail: "Tap to open", ...openApp }
      : { headline: "Browsing as guest", detail: "Tap to sign up", url: createURL("sign-up") };
    if (!avatarUrl) {
      deleteAvatar();
      StatusWidget.updateSnapshot(base);
      return;
    }
    const controller = new AbortController();
    saveAvatar(avatarUrl, controller.signal).then((avatar) => {
      if (!controller.signal.aborted) StatusWidget.updateSnapshot(avatar ? { ...base, avatar } : base);
    });
    return () => controller.abort();
  }, [isPending, isAuthenticated, hasAccount, name, meLoaded, avatarUrl]);
}

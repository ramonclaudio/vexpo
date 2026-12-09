import type { NativeIntent } from "expo-router";

import { authClient } from "@/lib/auth-client";
import { resolveDeepLink } from "@/lib/deep-link";

function hasAccountSession(): boolean {
  const data = authClient.$store.atoms.session?.get()?.data;
  return !!data?.session && data.user?.isAnonymous !== true;
}

export const redirectSystemPath: NativeIntent["redirectSystemPath"] = ({ path }) => {
  try {
    const { href, params } = resolveDeepLink(path);
    if (!href) {
      if (__DEV__) console.warn("[NativeIntent] Blocked:", path);
      return "/";
    }
    if (href.startsWith("/auth/") && hasAccountSession()) return "/";
    const route = href as string;
    const search = new URLSearchParams(params).toString();
    return search ? `${route}?${search}` : route;
  } catch {
    return "/";
  }
};

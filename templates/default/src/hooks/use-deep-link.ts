import { useEffect, useRef } from "react";
import { addEventListener, useLinkingURL } from "expo-linking";
import { useRouter, useSegments, type Href } from "expo-router";

import { authClient } from "@/lib/auth-client";
import { resolveDeepLink } from "@/lib/deep-link";

export function useDeepLinkHandler(ready: boolean) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const isAuthenticated = !!session?.session;
  const url = useLinkingURL();
  const inAuth = useSegments().some((segment) => segment === "auth");
  const pendingUrl = useRef<string | null>(null);
  const seenUrl = useRef<string | null>(null);
  const signedIn = useRef(isAuthenticated && ready);

  useEffect(() => {
    signedIn.current = isAuthenticated && ready;
  }, [isAuthenticated, ready]);

  useEffect(() => {
    const subscription = addEventListener("url", (event) => {
      if (!signedIn.current) pendingUrl.current = event.url;
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!url) return;
    const isNew = url !== seenUrl.current;
    seenUrl.current = url;

    if (!isAuthenticated || !ready) {
      if (isNew) pendingUrl.current = url;
      return;
    }

    if (!ready || inAuth || pendingUrl.current !== url) return;
    pendingUrl.current = null;

    // Auth links already opened their screen while signed out, and the auth stack is gone now.
    const resolved = resolveDeepLink(url);
    if (!resolved.href || resolved.href.startsWith("/auth/")) return;
    router.navigate({ pathname: resolved.href, params: resolved.params } as Href);
  }, [isAuthenticated, ready, url, inAuth, router]);
}

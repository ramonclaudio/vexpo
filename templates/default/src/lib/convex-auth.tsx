import { ConvexProviderWithAuth, type ConvexReactClient } from "convex/react";
import { addNetworkStateListener } from "expo-network";
import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { AppState } from "react-native";

import { authClient } from "./auth-client";

let authEpoch = 0;
const epochListeners = new Set<() => void>();

function subscribeEpoch(listener: () => void) {
  epochListeners.add(listener);
  return () => {
    epochListeners.delete(listener);
  };
}

export function refreshConvexAuth() {
  authEpoch++;
  epochListeners.forEach((fn) => fn());
}

const TOKEN_TIMEOUT_MS = 10_000;
const RETRY_DELAYS_MS = [0, 500, 1000];

let tokenUnreachable = false;
let tokenSeq = 0;
let inflight: { key: string; promise: Promise<string | null> } | null = null;

async function requestToken(): Promise<{ token: string | null; retry: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TOKEN_TIMEOUT_MS);
  try {
    const { data, error } = await authClient.convex.token({
      fetchOptions: { throw: false, signal: controller.signal },
    });
    if (data?.token) return { token: data.token, retry: false };
    const status = error?.status ?? 0;
    if (status === 401) authClient.$store.notify("$sessionSignal");
    return { token: null, retry: status === 429 || status < 400 || status >= 500 };
  } catch {
    return { token: null, retry: true };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchConvexToken(): Promise<string | null> {
  const seq = ++tokenSeq;
  for (const delay of RETRY_DELAYS_MS) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    const { token, retry } = await requestToken();
    if (token || !retry) {
      if (seq === tokenSeq) tokenUnreachable = false;
      return token;
    }
  }
  if (seq === tokenSeq) tokenUnreachable = true;
  return null;
}

const STORED_TOKEN = /(?:^|; )(?:__Secure-)?better-auth\.convex_jwt=([^;]+)/;
const MIN_TOKEN_LIFE_MS = 60_000;

async function storedToken(userId: string | null): Promise<string | null> {
  try {
    const token = STORED_TOKEN.exec(await authClient.getCookie())?.[1];
    const payload = token?.split(".")[1];
    if (!token || !payload) return null;
    const { sub, exp } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return sub === userId && exp * 1000 - Date.now() > MIN_TOKEN_LIFE_MS ? token : null;
  } catch {
    return null;
  }
}

function sharedToken(key: string, forceRefreshToken: boolean): Promise<string | null> {
  if (!forceRefreshToken && inflight?.key === key) return inflight.promise;
  const promise = fetchConvexToken().finally(() => {
    if (inflight?.promise === promise) inflight = null;
  });
  inflight = { key, promise };
  return promise;
}

function tokenFetcher(userId: string | null, epoch: number) {
  const key = `${userId}:${epoch}`;
  return async ({ forceRefreshToken = false }: { forceRefreshToken?: boolean } = {}) => {
    const stored = forceRefreshToken ? null : await storedToken(userId);
    if (!stored) return sharedToken(key, forceRefreshToken);
    tokenUnreachable = false;
    return stored;
  };
}

function retryIfUnreachable() {
  if (tokenUnreachable) refreshConvexAuth();
}

function useBetterAuthForConvex() {
  const { data: session, isPending } = authClient.useSession();
  const isAuthenticated = !!session?.session;
  const userId = session?.user?.id ?? null;
  const epoch = useSyncExternalStore(subscribeEpoch, () => authEpoch);

  const fetchAccessToken = useMemo(() => tokenFetcher(userId, epoch), [userId, epoch]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") retryIfUnreachable();
    });
    const network = addNetworkStateListener((state) => {
      if (state.isInternetReachable) retryIfUnreachable();
    });
    return () => {
      app.remove();
      network.remove();
    };
  }, [isAuthenticated]);

  return useMemo(
    () => ({
      isLoading: isPending && !isAuthenticated,
      isAuthenticated,
      fetchAccessToken,
    }),
    [isPending, isAuthenticated, fetchAccessToken],
  );
}

const AUTH_PROPS = { useAuth: useBetterAuthForConvex };

export function BetterAuthConvexProvider({
  children,
  client,
}: {
  children: ReactNode;
  client: ConvexReactClient;
}) {
  return (
    <ConvexProviderWithAuth client={client} {...AUTH_PROPS}>
      {children}
    </ConvexProviderWithAuth>
  );
}

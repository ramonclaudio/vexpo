import { ObserveInteractiveMarker } from "expo-observe";
import { useEffect, useEffectEvent, useState } from "react";
import { Column, Row } from "@expo/ui";
import {
  accessibilityElement,
  accessibilityInputLabels,
  animation,
  Animation,
  dynamicTypeSize,
  privacySensitive,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";

import { deviceLabel } from "@/convex/constants";
import { Duration, DynamicType, toSeconds } from "@/constants/ui";
import { PlainButton, SecondaryButton } from "@/components/ui/capsule-button";
import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { ConfirmAlert } from "@/components/ui/dialogs";
import { SectionLabel } from "@/components/ui/section-label";
import { HelperText } from "@/components/ui/helper-text";
import { SkeletonSessions } from "@/components/ui/skeleton";
import { ErrorText } from "@/components/ui/status-text";
import { Text } from "@/components/ui/text";
import { announce } from "@/lib/a11y";

import { authClient, signOut } from "@/lib/auth-client";
import { haptics } from "@/lib/haptics";
import { accessibilityLabel, grow } from "@/lib/modifiers";
import { fail, succeed } from "@/lib/form-result";
import { Page, Screen } from "@/components/ui/page";
import { useColors } from "@/hooks/use-theme";
import { useScenePrivacy } from "@/hooks/use-scene-privacy";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

type SessionRow = (typeof authClient.$Infer.Session)["session"];

function formatRelative(date: Date): string {
  const now = Date.now();
  const delta = Math.max(0, now - date.getTime());
  const seconds = Math.floor(delta / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function formatIp(ip: string): string {
  const groups = ip.split(":");
  if (groups.length !== 8) return ip;
  const short = groups.map((g) => g.replace(/^0+(?=.)/, "").toLowerCase());
  let start = -1;
  let length = 0;
  for (let i = 0; i < short.length;) {
    if (short[i] !== "0") {
      i++;
      continue;
    }
    let j = i;
    while (j < short.length && short[j] === "0") j++;
    if (j - i > length) [start, length] = [i, j - i];
    i = j;
  }
  if (length < 2) return short.join(":");
  return `${short.slice(0, start).join(":")}::${short.slice(start + length).join(":")}`;
}

type LoadError = "network" | "stale";

type LoadResult = { sessions: SessionRow[] } | { error: LoadError };

type SessionsState =
  | { status: "loading" }
  | { status: "failed"; error: LoadError }
  | { status: "loaded"; sessions: SessionRow[]; refreshError: LoadError | null };

function afterLoad(prev: SessionsState, result: LoadResult): SessionsState {
  if ("sessions" in result) {
    return { status: "loaded", sessions: result.sessions, refreshError: null };
  }
  if (prev.status === "loaded") return { ...prev, refreshError: result.error };
  return { status: "failed", error: result.error };
}

function beforeRetry(prev: SessionsState): SessionsState {
  return prev.status === "loaded" ? { ...prev, refreshError: null } : { status: "loading" };
}

function withoutSession(prev: SessionsState, token: string): SessionsState {
  if (prev.status !== "loaded") return prev;
  return { ...prev, sessions: prev.sessions.filter((s) => s.token !== token) };
}

async function fetchSessions(): Promise<LoadResult> {
  try {
    const res = await authClient.listSessions();
    if (res.error) {
      return { error: res.error.code === "SESSION_NOT_FRESH" ? "stale" : "network" };
    }
    return { sessions: (res.data ?? []).map((s) => ({ ...s, createdAt: new Date(s.createdAt) })) };
  } catch {
    return { error: "network" };
  }
}

function createSequence() {
  let latest = 0;
  return {
    next: () => ++latest,
    isLatest: (id: number) => id === latest,
  };
}

async function revokeSessionToken(token: string): Promise<boolean> {
  try {
    const res = await authClient.revokeSession({ token });
    return !res.error;
  } catch {
    return false;
  }
}

export default function SessionsScreen() {
  const colors = useColors();
  const scenePrivacy = useScenePrivacy();
  const reduceMotion = useReducedMotion();
  const { data: current } = authClient.useSession();
  const currentToken = current?.session?.token ?? null;
  const [state, setState] = useState<SessionsState>({ status: "loading" });
  const sessions = state.status === "loaded" ? state.sessions : null;
  const loadError =
    state.status === "failed" ? state.error : state.status === "loaded" ? state.refreshError : null;
  const [revoking, setRevoking] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [confirmToken, setConfirmToken] = useState<string | null>(null);
  const [loadSequence] = useState(createSequence);

  const applyIfLatest = (id: number, result: LoadResult) => {
    if (loadSequence.isLatest(id)) setState((prev) => afterLoad(prev, result));
  };

  const load = async () => {
    const id = loadSequence.next();
    applyIfLatest(id, await fetchSessions());
  };

  const onInitialLoad = useEffectEvent(applyIfLatest);

  useEffect(() => {
    const id = loadSequence.next();
    void fetchSessions().then((result) => onInitialLoad(id, result));
  }, [loadSequence]);

  const retry = () => {
    setState(beforeRetry);
    void load();
  };

  const revoke = async (token: string) => {
    haptics.medium();
    announce("Revoking session");
    setRevoking(true);
    setRevokeError(null);
    const revoked = await revokeSessionToken(token);
    if (revoked) {
      setState((prev) => withoutSession(prev, token));
      succeed("Session revoked");
      await load();
    } else {
      setRevokeError(fail("Couldn't revoke session").error);
    }
    setRevoking(false);
  };

  const handleSignOut = () => {
    void signOut();
  };

  const hasOtherSessions = sessions?.some((s) => s.token !== currentToken) ?? false;

  if (!sessions && !loadError) {
    return (
      <Screen>
        <SkeletonSessions />
      </Screen>
    );
  }

  if (!sessions?.length) {
    return (
      <Page centered top={24}>
        {sessions ? (
          <ContentUnavailable
            title="No sessions found"
            systemImage="list.bullet.rectangle.portrait"
          />
        ) : loadError === "stale" ? (
          <ContentUnavailable
            title="Sign in again to manage sessions"
            systemImage="lock.shield"
            description="For your security, managing sessions needs a recent sign-in. Sign out, sign back in, and come back here."
            actions={
              <>
                <SecondaryButton label="Sign out" onPress={handleSignOut} />
                <SecondaryButton label="Try again" onPress={retry} />
              </>
            }
          />
        ) : (
          <ContentUnavailable
            title="Couldn't load sessions"
            systemImage="exclamationmark.triangle"
            description="Check your connection and try again."
            actions={<SecondaryButton label="Try again" onPress={retry} />}
          />
        )}
      </Page>
    );
  }

  return (
    <Page
      top={24}
      spacing={12}
      anchored={false}
      onRefresh={load}
      modifiers={[
        ...scenePrivacy,
        ...(reduceMotion
          ? []
          : [
              animation(
                Animation.smooth({ duration: toSeconds(Duration.normal) }),
                sessions.length,
              ),
            ]),
      ]}
    >
      <ObserveInteractiveMarker />
      <SectionLabel>ACTIVE SESSIONS</SectionLabel>
      {sessions.map((s) => {
        const isCurrent = s.token === currentToken;
        const device = deviceLabel(s.userAgent);
        return (
          <Row
            key={s.id}
            spacing={12}
            alignment="center"
            style={{
              width: "100%",
              paddingHorizontal: 20,
              paddingVertical: 14,
              backgroundColor: colors.muted,
              borderRadius: 20,
            }}
          >
            <Column spacing={2} modifiers={[grow, accessibilityElement("combine")]}>
              <Row spacing={8} alignment="center">
                <Text size={16} weight="semibold" modifiers={[textSelection(true)]}>
                  {device}
                </Text>
                {isCurrent ? (
                  <Text
                    size={11}
                    weight="semibold"
                    color={colors.primaryForeground}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      backgroundColor: colors.primary,
                      borderRadius: 8,
                    }}
                    modifiers={[dynamicTypeSize({ max: DynamicType.control })]}
                  >
                    This device
                  </Text>
                ) : null}
              </Row>
              <HelperText modifiers={[textSelection(true), privacySensitive()]}>
                {`${s.ipAddress ? formatIp(s.ipAddress) : "Unknown IP"} · ${formatRelative(s.createdAt)}`}
              </HelperText>
            </Column>
            {isCurrent ? null : (
              <ConfirmAlert
                title="Revoke this session?"
                message={`Signing out ${device} ends the session everywhere it is active.`}
                confirmLabel="Revoke"
                onConfirm={() => {
                  setConfirmToken(null);
                  void revoke(s.token);
                }}
                isPresented={confirmToken === s.token}
                onPresentedChange={(shown) => setConfirmToken(shown ? s.token : null)}
              >
                <PlainButton
                  label="Revoke"
                  weight="medium"
                  color={colors.destructive}
                  disabled={revoking}
                  modifiers={[
                    accessibilityLabel(`Revoke ${device}`),
                    accessibilityInputLabels(["Revoke", `Revoke ${device}`]),
                  ]}
                  onPress={() => {
                    haptics.warning();
                    setConfirmToken(s.token);
                  }}
                />
              </ConfirmAlert>
            )}
          </Row>
        );
      })}
      {hasOtherSessions ? null : <HelperText>No other devices are signed in.</HelperText>}
      {revoking ? (
        <HelperText align="center" style={{ width: "100%" }}>
          Revoking session...
        </HelperText>
      ) : null}
      {revokeError ? <ErrorText>{revokeError}</ErrorText> : null}
      {loadError ? (
        <ErrorText>
          {loadError === "stale"
            ? "Sign in again to refresh your sessions."
            : "Couldn't refresh sessions. Check your connection and try again."}
        </ErrorText>
      ) : null}
    </Page>
  );
}

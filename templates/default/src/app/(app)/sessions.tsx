import { useEffect, useEffectEvent, useState } from "react";
import { Host, ScrollView, Button, Text, VStack, HStack, Spacer, Alert } from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  accessibilityInputLabels,
  accessibilityLabel,
  animation,
  Animation,
  background,
  buttonStyle,
  contentShape,
  disabled,
  dynamicTypeSize,
  shapes,
  foregroundStyle,
  frame,
  multilineTextAlignment,
  padding,
  privacySensitive,
  refreshable,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";

import { TouchTarget } from "@/constants/layout";
import { DynamicType, Duration, toSeconds } from "@/constants/ui";
import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { SectionLabel } from "@/components/ui/section-label";
import { HelperText } from "@/components/ui/helper-text";
import { SkeletonSessions } from "@/components/ui/skeleton";
import { ErrorText } from "@/components/ui/status-text";
import { readableWidth } from "@/components/ui/page";
import { announce } from "@/lib/a11y";
import { useDynamicFont } from "@/lib/dynamic-font";

import { authClient, signOut } from "@/lib/auth-client";
import { haptics } from "@/lib/haptics";
import { fail, succeed } from "@/lib/form-result";
import { Colors } from "@/constants/theme";
import { useScenePrivacy } from "@/hooks/use-scene-privacy";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

type SessionRow = (typeof authClient.$Infer.Session)["session"];

const DEVICES: [RegExp, string][] = [
  [/CFNetwork|Darwin|iPhone/i, "iPhone"],
  [/iPad/i, "iPad"],
  [/Mac/i, "Mac"],
  [/Android/i, "Android"],
  [/Windows/i, "Windows"],
  [/Linux/i, "Linux"],
];

function deviceLabel(userAgent?: string | null): string {
  if (!userAgent) return "Unknown device";
  return DEVICES.find(([re]) => re.test(userAgent))?.[1] ?? userAgent.slice(0, 40);
}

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
  for (let i = 0; i < short.length; ) {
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
  const dfont = useDynamicFont();
  const scenePrivacy = useScenePrivacy();
  const reduceMotion = useReducedMotion();
  const { data: current } = authClient.useSession();
  const currentToken = current?.session?.token ?? null;
  const [state, setState] = useState<SessionsState>({ status: "loading" });
  const sessions = state.status === "loaded" ? state.sessions : null;
  const loadError =
    state.status === "failed"
      ? state.error
      : state.status === "loaded"
        ? state.refreshError
        : null;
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

  return (
    <Host
      alignment="center"
      seedColor={Colors.primary}
      style={{ flex: 1, backgroundColor: Colors.background }}
      modifiers={scenePrivacy}
    >
      {sessions === null ? (
        loadError === "stale" ? (
          <ContentUnavailable
            title="Sign in again to manage sessions"
            systemImage="lock.shield"
            description="For your security, managing sessions needs a recent sign-in. Sign out, sign back in, and come back here."
            actions={
              <>
                <Button label="Sign out" onPress={handleSignOut} />
                <Button label="Try again" onPress={retry} />
              </>
            }
          />
        ) : loadError ? (
          <ContentUnavailable
            title="Couldn't load sessions"
            systemImage="exclamationmark.triangle"
            description="Check your connection and try again."
            actions={<Button label="Try again" onPress={retry} />}
          />
        ) : (
          <SkeletonSessions />
        )
      ) : sessions.length === 0 ? (
        <ContentUnavailable
          title="No sessions found"
          systemImage="list.bullet.rectangle.portrait"
        />
      ) : (
        <ScrollView modifiers={[refreshable(load)]}>
          <VStack
            spacing={12}
            alignment="leading"
            modifiers={[
              padding({ horizontal: 24, top: 24, bottom: 40 }),
              ...readableWidth,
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
            <SectionLabel>ACTIVE SESSIONS</SectionLabel>
            {sessions.map((s) => {
              const isCurrent = s.token === currentToken;
              return (
                <HStack
                  key={s.id}
                  spacing={12}
                  alignment="center"
                  modifiers={[
                    frame({ maxWidth: Infinity }),
                    padding({ horizontal: 20, vertical: 14 }),
                    background(
                      Colors.muted,
                      shapes.roundedRectangle({
                        cornerRadius: 20,
                        roundedCornerStyle: "continuous",
                      }),
                    ),
                  ]}
                >
                  <VStack
                    alignment="leading"
                    spacing={2}
                    modifiers={[accessibilityElement("combine")]}
                  >
                    <HStack spacing={8} alignment="center">
                      <Text
                        modifiers={[dfont({ size: 16, weight: "semibold" }), textSelection(true)]}
                      >
                        {deviceLabel(s.userAgent)}
                      </Text>
                      {isCurrent ? (
                        <Text
                          modifiers={[
                            dfont({ size: 11, weight: "semibold" }),
                            foregroundStyle(Colors.primaryForeground),
                            padding({ horizontal: 8, vertical: 2 }),
                            background(
                              Colors.primary,
                              shapes.roundedRectangle({
                                cornerRadius: 8,
                                roundedCornerStyle: "continuous",
                              }),
                            ),
                            dynamicTypeSize({ max: DynamicType.control }),
                          ]}
                        >
                          This device
                        </Text>
                      ) : null}
                    </HStack>
                    <Text
                      modifiers={[
                        dfont({ size: 13 }),
                        foregroundStyle(Colors.mutedForeground),
                        textSelection(true),
                        privacySensitive(),
                      ]}
                    >
                      {s.ipAddress ? formatIp(s.ipAddress) : "Unknown IP"} · {formatRelative(s.createdAt)}
                    </Text>
                  </VStack>
                  <Spacer />
                  {isCurrent ? null : (
                    <Alert
                      title="Revoke this session?"
                      isPresented={confirmToken === s.token}
                      onIsPresentedChange={(v) => setConfirmToken(v ? s.token : null)}
                    >
                      <Alert.Trigger>
                        <Button
                          modifiers={[
                            buttonStyle("plain"),
                            frame({ minHeight: TouchTarget.min }),
                            contentShape(shapes.rectangle()),
                            disabled(revoking),
                            accessibilityLabel(`Revoke ${deviceLabel(s.userAgent)}`),
                            accessibilityInputLabels([
                              "Revoke",
                              `Revoke ${deviceLabel(s.userAgent)}`,
                            ]),
                          ]}
                          onPress={() => {
                            haptics.warning();
                            setConfirmToken(s.token);
                          }}
                        >
                          <Text
                            modifiers={[
                              dfont({ size: 14, weight: "medium" }),
                              foregroundStyle(Colors.destructive),
                            ]}
                          >
                            Revoke
                          </Text>
                        </Button>
                      </Alert.Trigger>
                      <Alert.Actions>
                        <Button
                          label="Revoke"
                          role="destructive"
                          onPress={() => {
                            setConfirmToken(null);
                            void revoke(s.token);
                          }}
                        />
                        <Button label="Cancel" role="cancel" />
                      </Alert.Actions>
                      <Alert.Message>
                        <Text>
                          Signing out {deviceLabel(s.userAgent)} ends the session everywhere it is
                          active.
                        </Text>
                      </Alert.Message>
                    </Alert>
                  )}
                </HStack>
              );
            })}
            {hasOtherSessions ? null : <HelperText>No other devices are signed in.</HelperText>}
            {revoking ? (
              <Text
                modifiers={[
                  dfont({ size: 13 }),
                  foregroundStyle(Colors.mutedForeground),
                  multilineTextAlignment("center"),
                  frame({ maxWidth: Infinity }),
                ]}
              >
                Revoking session...
              </Text>
            ) : null}
            {revokeError ? <ErrorText>{revokeError}</ErrorText> : null}
            {loadError ? (
              <ErrorText>
                {loadError === "stale"
                  ? "Sign in again to refresh your sessions."
                  : "Couldn't refresh sessions. Check your connection and try again."}
              </ErrorText>
            ) : null}
          </VStack>
        </ScrollView>
      )}
    </Host>
  );
}

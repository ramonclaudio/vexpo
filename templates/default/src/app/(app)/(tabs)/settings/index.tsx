import { useEffect, useState } from "react";
import * as Application from "expo-application";
import Constants from "expo-constants";
import { useDeleteAccount } from "@/hooks/use-delete-account";
import { useSignOutMutation } from "@/hooks/use-sign-out-mutation";
import { useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { Column, Row } from "@expo/ui";
import { privacySensitive, textSelection, truncationMode } from "@expo/ui/swift-ui/modifiers";

import { api } from "@/convex/_generated/api";
import { ACCOUNT_DELETION_GRACE_MS, GUEST_NAME } from "@/convex/constants";
import { CapsuleRowButton } from "@/components/ui/capsule-row-button";
import { ConfirmAlert } from "@/components/ui/dialogs";
import { HelperText } from "@/components/ui/helper-text";
import { Icon } from "@/components/ui/icon";
import { Avatar } from "@/components/ui/remote-avatar";
import { SectionLabel } from "@/components/ui/section-label";
import { ErrorText } from "@/components/ui/status-text";
import { TruncatedText } from "@/components/ui/truncated-text";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { Page } from "@/components/ui/page";
import { Pressable } from "@/components/ui/pressable";
import { useColors } from "@/hooks/use-theme";
import { useScenePrivacy } from "@/hooks/use-scene-privacy";
import { useEdgeInsets } from "@/hooks/use-edge-insets";
import { haptics } from "@/lib/haptics";
import { grow } from "@/lib/modifiers";

const HEADER_AVATAR_SIZE = 56;
const GRACE_DAYS = Math.round(ACCOUNT_DELETION_GRACE_MS / (24 * 60 * 60 * 1000));

const APP_VERSION =
  Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? "1.0.0";
const VERSION_LABEL = Application.nativeBuildVersion
  ? `v${APP_VERSION} (${Application.nativeBuildVersion})`
  : `v${APP_VERSION}`;

async function isTestFlight(): Promise<boolean> {
  try {
    const [environment, releaseType] = await Promise.all([
      Application.getAppleStoreEnvironmentAsync(),
      Application.getIosApplicationReleaseTypeAsync(),
    ]);
    return (
      environment === "sandbox" && releaseType === Application.ApplicationReleaseType.APP_STORE
    );
  } catch {
    return false;
  }
}

function guestSubtitle(name: string | undefined, hasPhoto: boolean): string {
  const needsName = !name || name === GUEST_NAME;
  if (needsName && !hasPhoto) return "Add a name and a photo";
  if (needsName) return "Add a name";
  if (!hasPhoto) return "Add a photo";
  return "Guest session";
}

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const scenePrivacy = useScenePrivacy();
  const { top } = useEdgeInsets();
  const me = useQuery(api.users.getMe);
  const { isGuest } = useAuthStatus();
  const { deleteAccount, deleteError, isDeleting } = useDeleteAccount();
  const [discardGuest, discardError, isDiscarding] = useSignOutMutation(api.users.discardGuest, {
    pendingAnnouncement: "Discarding guest data",
  });

  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [showDiscardGuest, setShowDiscardGuest] = useState(false);
  const [testFlight, setTestFlight] = useState(false);

  useEffect(() => {
    let active = true;
    isTestFlight().then((value) => {
      if (active) setTestFlight(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Page top={top + 24} spacing={12} anchored={false} modifiers={scenePrivacy}>
      <Pressable
        minHeight={80}
        hint="Opens your profile"
        style={{ width: "100%", backgroundColor: colors.muted, borderRadius: 40 }}
        onPress={() => router.push("/profile")}
      >
        <Row
          spacing={16}
          alignment="center"
          style={{ width: "100%", paddingLeft: 8, paddingRight: 16 }}
        >
          <Avatar url={me?.avatarUrl ?? null} size={HEADER_AVATAR_SIZE} />
          <Column spacing={2} modifiers={[grow]}>
            <TruncatedText size={17} weight="semibold" color={colors.foreground} lines={2}>
              {me?.name ?? "Loading..."}
            </TruncatedText>
            {isGuest ? (
              <TruncatedText size={14} color={colors.mutedForeground} lines={2}>
                {guestSubtitle(me?.name, me?.hasUploadedAvatar === true)}
              </TruncatedText>
            ) : me?.email ? (
              <TruncatedText
                size={14}
                color={colors.mutedForeground}
                lines={1}
                modifiers={[truncationMode("middle"), textSelection(true), privacySensitive()]}
              >
                {me.email}
              </TruncatedText>
            ) : null}
          </Column>
          <Icon name="chevron.right" size={13} color={colors.mutedForeground} />
        </Row>
      </Pressable>

      <Column spacing={8} style={{ width: "100%" }}>
        <SectionLabel>ACCOUNT</SectionLabel>
        {isGuest ? (
          <CapsuleRowButton
            label="Create an account"
            inputLabels={["Create an account", "Sign up"]}
            systemImage="person.crop.circle.badge.plus"
            onPress={() => router.push("/auth/sign-up")}
          />
        ) : (
          <CapsuleRowButton
            label="Sessions"
            systemImage="list.bullet.rectangle.portrait"
            onPress={() => router.push("/sessions")}
          />
        )}
        <CapsuleRowButton
          label="Preferences"
          systemImage="slider.horizontal.3"
          onPress={() => router.push("/settings/preferences")}
        />
      </Column>

      <Column spacing={8} style={{ width: "100%" }}>
        <SectionLabel>SUPPORT</SectionLabel>
        <CapsuleRowButton
          label="Help & Feedback"
          inputLabels={["Help and Feedback", "Help", "Feedback"]}
          systemImage="questionmark.bubble.fill"
          onPress={() => router.push("/help")}
        />
        <CapsuleRowButton
          label="Privacy"
          systemImage="lock.shield.fill"
          onPress={() => router.push("/privacy")}
        />
      </Column>

      <Column spacing={8} style={{ width: "100%" }}>
        <SectionLabel>DANGER ZONE</SectionLabel>
        {isGuest ? (
          <ConfirmAlert
            title="Discard guest data?"
            message="This deletes everything from this guest session right away. There is no account to sign back into, so it cannot be undone."
            confirmLabel="Discard"
            onConfirm={discardGuest}
            isPresented={showDiscardGuest}
            onPresentedChange={setShowDiscardGuest}
          >
            <CapsuleRowButton
              label={isDiscarding ? "Discarding..." : "Discard guest data"}
              systemImage="trash"
              onPress={() => {
                haptics.warning();
                setShowDiscardGuest(true);
              }}
              destructive
              disabled={isDiscarding}
            />
          </ConfirmAlert>
        ) : (
          <ConfirmAlert
            title="Delete account?"
            message={`Your account is scheduled for permanent deletion in ${GRACE_DAYS} days. Sign in within that window to restore it.`}
            confirmLabel="Delete Account"
            onConfirm={deleteAccount}
            isPresented={showDeleteAccount}
            onPresentedChange={setShowDeleteAccount}
          >
            <CapsuleRowButton
              label={isDeleting ? "Deleting..." : "Delete account"}
              systemImage="trash"
              onPress={() => {
                haptics.warning();
                setShowDeleteAccount(true);
              }}
              destructive
              disabled={isDeleting}
            />
          </ConfirmAlert>
        )}
      </Column>

      {deleteError ? <ErrorText>{deleteError}</ErrorText> : null}
      {discardError ? <ErrorText>{discardError}</ErrorText> : null}

      <Column alignment="center" style={{ width: "100%", paddingTop: 16 }}>
        <HelperText size={12}>
          {testFlight ? `${VERSION_LABEL} · TestFlight` : VERSION_LABEL}
        </HelperText>
      </Column>
    </Page>
  );
}

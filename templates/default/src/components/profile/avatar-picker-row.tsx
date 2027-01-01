import { Column, Row, Spacer } from "@expo/ui";
import { privacySensitive, strokeBorder, truncationMode } from "@expo/ui/swift-ui/modifiers";

import { ActionDialog } from "@/components/ui/dialogs";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Spinner } from "@/components/ui/progress";
import { Avatar } from "@/components/ui/remote-avatar";
import { Text } from "@/components/ui/text";
import { TruncatedText } from "@/components/ui/truncated-text";
import { useColors } from "@/hooks/use-theme";
import type { AuthUser } from "@/convex/auth";
import { grow } from "@/lib/modifiers";

const AVATAR_SIZE = 96;

export type AvatarSource = "library" | "camera";

export function AvatarPickerRow({
  me,
  isGuest,
  avatarPicker,
  setAvatarPicker,
  avatarUpdating,
  onPick,
  onRemove,
}: {
  me: Pick<AuthUser, "name" | "email" | "avatarUrl" | "hasUploadedAvatar">;
  isGuest: boolean;
  avatarPicker: boolean;
  setAvatarPicker: (v: boolean) => void;
  avatarUpdating: boolean;
  onPick: (source: AvatarSource) => void;
  onRemove: () => void;
}) {
  const colors = useColors();
  const photo = <AvatarView avatarUrl={me.avatarUrl} loading={avatarUpdating} />;
  const details = (
    <Column spacing={4} modifiers={[grow]}>
      <Text size={17} weight="semibold">
        {me.name}
      </Text>
      <TruncatedText
        size={14}
        color={colors.mutedForeground}
        lines={1}
        modifiers={[truncationMode("middle"), privacySensitive()]}
      >
        {isGuest ? "Tap to add a photo" : me.email}
      </TruncatedText>
    </Column>
  );
  const camera = <Icon name="camera.circle.fill" size={28} color={colors.primary} />;

  return (
    <ActionDialog
      title="Profile photo"
      isPresented={avatarPicker}
      onPresentedChange={setAvatarPicker}
      actions={[
        { label: "Choose Photo", onPress: () => onPick("library") },
        { label: "Take Photo", onPress: () => onPick("camera") },
        ...(me.hasUploadedAvatar
          ? [{ label: "Remove Photo", destructive: true, onPress: onRemove }]
          : []),
      ]}
    >
      <Pressable
        disabled={avatarUpdating}
        label={
          process.env.EXPO_OS === "android" ? `${me.name}, change your profile photo` : undefined
        }
        hint="Change your profile photo"
        inputLabels={["Change profile photo", "Profile photo", "Add a photo"]}
        style={{ width: "100%" }}
        onPress={() => setAvatarPicker(true)}
      >
        <Row spacing={16} alignment="center" style={{ width: "100%" }}>
          {photo}
          {details}
          {camera}
        </Row>
      </Pressable>
    </ActionDialog>
  );
}

function AvatarView({ avatarUrl, loading }: { avatarUrl: string | null; loading: boolean }) {
  const colors = useColors();
  if (!loading) return <Avatar url={avatarUrl} size={AVATAR_SIZE} />;
  return (
    <Row
      alignment="center"
      style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}
      modifiers={[
        strokeBorder({
          content: colors.mutedForeground,
          shape: "circle",
          style: { lineWidth: 2, lineCap: "round", dash: [4, 6] },
        }),
      ]}
    >
      <Spacer flexible />
      <Spinner label="Updating profile photo" />
      <Spacer flexible />
    </Row>
  );
}

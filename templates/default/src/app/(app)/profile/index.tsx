import {
  startTransition,
  useActionState,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { Image as ExpoImage } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { openSettings } from "expo-linking";
import { useRouter, Stack } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { Host, ScrollView, VStack, useNativeState } from "@expo/ui/swift-ui";
import {
  defaultScrollAnchorForRole,
  padding,
  scrollDismissesKeyboard,
} from "@expo/ui/swift-ui/modifiers";

import { api } from "@/convex/_generated/api";
import { BIO_MAX_LENGTH } from "@/convex/constants";
import { authClient, signOut } from "@/lib/auth-client";
import { uploadAvatar } from "@/lib/avatar-upload";
import { haptics } from "@/lib/haptics";
import {
  firstError,
  guestProfileSchema,
  profileUpdateOptionalUsernameSchema,
  profileUpdateSchema,
} from "@/lib/schemas";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { Colors } from "@/constants/theme";
import { useScenePrivacy } from "@/hooks/use-scene-privacy";
import { ErrorText, SuccessText } from "@/components/ui/status-text";
import { formatError } from "@/lib/convex-error";
import { SkeletonProfile } from "@/components/ui/skeleton";
import { AvatarPickerRow } from "@/components/profile/avatar-picker-row";
import { AccountActions } from "@/components/profile/account-actions";
import { EmailOtpVerify } from "@/components/profile/email-otp-verify";
import { ProfileFields } from "@/components/profile/profile-fields";
import { SecondaryButton } from "@/components/ui/capsule-button";
import { fail, succeed } from "@/lib/form-result";
import { otpErrorInfo } from "@/lib/otp-errors";

type SaveState = { error?: string; success?: string; pendingEmail?: string };
type OtpState = { error?: string; success?: string; email?: string };
type ProfileAction = "save" | "otp" | "avatar" | "signout";
type AvatarSource = "library" | "camera";
type TaskResult = { error?: string };

type AvatarState =
  | { status: "idle" }
  | { status: "updating" }
  | { status: "failed"; message: string; offerSettings: boolean };

async function settle(task: () => Promise<unknown>): Promise<TaskResult> {
  try {
    await task();
    return {};
  } catch (err) {
    return { error: formatError(err) };
  }
}

function changeEmailErrorMessage(error: { code?: string; status?: number; message?: string }) {
  return otpErrorInfo(error)?.message ?? error.message ?? "Invalid or expired code";
}

async function launchPicker(
  source: AvatarSource,
): Promise<ImagePicker.ImagePickerResult | { error: string }> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    allowsEditing: true,
    quality: 0.8,
    ...(source === "camera" ? { cameraType: ImagePicker.CameraType.front } : {}),
  };
  try {
    return source === "camera"
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  } catch (err) {
    return { error: formatError(err) };
  }
}

async function tryOpenSettings(): Promise<boolean> {
  try {
    await openSettings();
    return true;
  } catch {
    return false;
  }
}

type EditableProfile = {
  name: string;
  username?: string | null;
  email: string;
  bio?: string | null;
};

type FieldValues = { name: string; username: string; email: string; bio: string };

function fieldValues(me: EditableProfile | null | undefined): FieldValues {
  return {
    name: me?.name ?? "",
    username: me?.username ?? "",
    email: me?.email ?? "",
    bio: me?.bio ?? "",
  };
}

function useField(initial: string) {
  const native = useNativeState(initial);
  const [value, setValue] = useState(initial);
  return {
    native,
    value,
    set: (next: string) => {
      native.set(next);
      setValue(next);
    },
    setValue,
  };
}

const FIELD_KEYS = ["name", "username", "email", "bio"] as const;

function useProfileFields(
  me: (EditableProfile & { _id: string; updatedAt: number }) | null | undefined,
) {
  const initial = fieldValues(me);
  const fields = {
    name: useField(initial.name),
    username: useField(initial.username),
    email: useField(initial.email),
    bio: useField(initial.bio),
  };

  const server = useRef(initial);
  const serverKey = me ? FIELD_KEYS.map((key) => initial[key]).join("\u0000") : null;
  const syncFromServer = useEffectEvent(() => {
    if (!me) return;
    const next = fieldValues(me);
    for (const key of FIELD_KEYS) {
      if (next[key] !== server.current[key]) fields[key].set(next[key]);
    }
    server.current = next;
  });
  useEffect(() => {
    syncFromServer();
  }, [serverKey]);

  return fields;
}

function checkBio(bio: string): { bio: string } | { error: string } {
  const trimmed = bio.trim();
  if (trimmed.length > BIO_MAX_LENGTH)
    return fail(`Bio must be ${BIO_MAX_LENGTH} characters or less`);
  return { bio: trimmed };
}

function hasProfileChanges(
  me: EditableProfile | null | undefined,
  v: FieldValues,
  isGuest: boolean,
): boolean {
  if (!me) return false;
  const nameOrBioChanged = v.name.trim() !== me.name || v.bio.trim() !== (me.bio ?? "");
  if (isGuest) return nameOrBioChanged;
  return (
    nameOrBioChanged ||
    v.username.trim().toLowerCase() !== (me.username ?? "") ||
    v.email.trim().toLowerCase() !== me.email.toLowerCase()
  );
}

type UpdateProfile = (args: { bio?: string }) => Promise<unknown>;

async function saveGuest(
  current: EditableProfile,
  { name, bio }: FieldValues,
  updateProfile: UpdateProfile,
): Promise<SaveState> {
  const nextName = name.trim();
  const parsed = guestProfileSchema.safeParse({ name: nextName });
  if (!parsed.success) {
    return fail(firstError(parsed)!);
  }

  const checked = checkBio(bio);
  if ("error" in checked) return checked;
  const trimmedBio = checked.bio;

  try {
    if (nextName !== current.name) {
      const res = await authClient.updateUser({ name: parsed.data.name });
      if (res.error) {
        return fail(res.error.message ?? "Failed to update profile");
      }
    }
    if (trimmedBio !== (current.bio ?? "")) {
      await updateProfile({ bio: trimmedBio.length === 0 ? undefined : trimmedBio });
    }
    succeed("Profile saved");
    return { success: "Saved" };
  } catch (err) {
    return fail(formatError(err));
  }
}

async function saveAccount(
  current: EditableProfile,
  { name, username, email, bio }: FieldValues,
  updateProfile: UpdateProfile,
): Promise<SaveState> {
  const schema = current.username ? profileUpdateSchema : profileUpdateOptionalUsernameSchema;
  const parsed = schema.safeParse({ name, username, email });
  if (!parsed.success) {
    return fail(firstError(parsed)!);
  }

  const checked = checkBio(bio);
  if ("error" in checked) return checked;
  const trimmedBio = checked.bio;

  const { name: nextName, username: nextUsername, email: nextEmail } = parsed.data;
  const identity: Record<string, string> = {};
  if (nextName !== current.name) identity.name = nextName;
  if (nextUsername !== (current.username ?? "")) identity.username = nextUsername;
  const bioChanged = trimmedBio !== (current.bio ?? "");
  const savesOther = Object.keys(identity).length > 0 || bioChanged;

  try {
    if (Object.keys(identity).length > 0) {
      const res = await authClient.updateUser(identity);
      if (res.error) {
        return fail(res.error.message ?? "Failed to update profile");
      }
    }

    if (bioChanged) {
      await updateProfile({ bio: trimmedBio.length === 0 ? undefined : trimmedBio });
    }

    if (nextEmail !== current.email.toLowerCase()) {
      const res = await authClient.emailOtp.requestEmailChange({ newEmail: nextEmail });
      if (res.error) {
        const reason = res.error.message ?? "Failed to update email";
        return fail(
          savesOther
            ? `Your other changes are saved, but the email change failed: ${reason}`
            : reason,
        );
      }
      succeed(`A 6‑digit code was sent to ${nextEmail}`);
      return { pendingEmail: nextEmail };
    }

    succeed("Profile saved");
    return { success: "Saved" };
  } catch (err) {
    return fail(formatError(err));
  }
}

export default function ProfileScreen() {
  const router = useRouter();
  const scenePrivacy = useScenePrivacy();
  const me = useQuery(api.users.getMe);
  const { isGuest } = useAuthStatus();
  const hasPasswordResult = useQuery(api.auth.hasPassword, isGuest ? "skip" : {});
  const providers = useQuery(api.auth.getEnabledProviders);
  const emailFeatures = providers?.emailFeatures === true;
  const updateProfile = useMutation(api.users.updateProfile);
  const deleteAvatar = useMutation(api.users.deleteAvatar);

  const fields = useProfileFields(me);
  const values: FieldValues = {
    name: fields.name.value,
    username: fields.username.value,
    email: fields.email.value,
    bio: fields.bio.value,
  };

  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const otpCodeState = useNativeState("");
  const [otp, setOtp] = useState("");
  const [avatarPicker, setAvatarPicker] = useState(false);
  const [lastAction, setLastAction] = useState<ProfileAction | null>(null);
  const hasChanges = hasProfileChanges(me, values, isGuest);

  const [saveState, save, isSaving] = useActionState<SaveState, void>(async () => {
    if (!me) return { error: "Not loaded" };
    const result = isGuest
      ? await saveGuest(me, values, updateProfile)
      : await saveAccount(me, values, updateProfile);
    if (result.pendingEmail) {
      setPendingEmail(result.pendingEmail);
      setOtp("");
      otpCodeState.set("");
    }
    return result;
  }, {} as SaveState);

  const [otpState, verifyOtp, isVerifying] = useActionState<OtpState, void>(async () => {
    const code = otpCodeState.get();
    if (!pendingEmail || code.length !== 6) {
      return { ...fail("Enter the 6‑digit code"), email: pendingEmail ?? undefined };
    }
    try {
      const res = await authClient.emailOtp.changeEmail({ newEmail: pendingEmail, otp: code });
      if (res.error) {
        return { ...fail(changeEmailErrorMessage(res.error)), email: pendingEmail };
      }
      succeed("Email updated");
      setPendingEmail(null);
      setOtp("");
      return { success: "Email updated" };
    } catch {
      return { ...fail("Verification failed"), email: pendingEmail };
    }
  }, {} as OtpState);

  const [avatar, setAvatar] = useState<AvatarState>({ status: "idle" });
  const avatarUpdating = avatar.status === "updating";
  const avatarError = avatar.status === "failed" ? avatar.message : null;
  const offerCameraSettings = avatar.status === "failed" && avatar.offerSettings;
  const avatarBusy = useRef(false);

  const raiseAvatarError = (message: string, offerSettings = false) => {
    setLastAction("avatar");
    setAvatar({ status: "failed", message: fail(message).error, offerSettings });
  };

  const openCameraSettings = async () => {
    if (!(await tryOpenSettings())) raiseAvatarError("Couldn't open Settings.");
  };

  const runAvatarTask = async (task: () => Promise<TaskResult>) => {
    setLastAction("avatar");
    setAvatar({ status: "updating" });
    const result = await task();
    setAvatar({ status: "idle" });
    avatarBusy.current = false;
    if (result.error) raiseAvatarError(result.error);
  };

  const pickAvatar = async (source: AvatarSource) => {
    setAvatarPicker(false);
    if (avatarBusy.current) return;
    avatarBusy.current = true;
    await new Promise((r) => setTimeout(r, 350));
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        avatarBusy.current = false;
        if (perm.canAskAgain) raiseAvatarError("Camera access denied");
        else raiseAvatarError("Camera access is off. Turn it on in Settings.", true);
        return;
      }
    }
    const result = await launchPicker(source);
    if ("error" in result) {
      avatarBusy.current = false;
      raiseAvatarError(result.error);
      return;
    }

    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) {
      avatarBusy.current = false;
      return;
    }

    await runAvatarTask(async () => {
      const uploaded = await uploadAvatar(asset);
      if ("error" in uploaded) return uploaded;
      if (uploaded.avatarUrl) {
        await ExpoImage.writeToCacheAsync(uploaded.uri, uploaded.avatarUrl).catch(() => {});
      }
      succeed("Profile photo updated");
      return {};
    });
  };

  const removeAvatar = async () => {
    setAvatarPicker(false);
    if (avatarBusy.current) return;
    avatarBusy.current = true;
    haptics.medium();
    await runAvatarTask(async () => {
      const result = await settle(() => deleteAvatar());
      if (!result.error) succeed("Profile photo removed");
      return result;
    });
  };

  const submitSave = () => {
    setLastAction("save");
    startTransition(() => save());
  };

  const submitOtp = () => {
    setLastAction("otp");
    startTransition(() => verifyOtp());
  };

  const submitSignOut = async () => {
    setLastAction("signout");
    await signOut();
  };

  const otpError = pendingEmail && otpState.email === pendingEmail ? otpState.error : undefined;
  const error =
    lastAction === "save"
      ? saveState.error
      : lastAction === "otp"
        ? otpError
        : lastAction === "avatar"
          ? avatarError
          : undefined;
  const success =
    lastAction === "save" && !hasChanges
      ? saveState.success
      : lastAction === "otp"
        ? otpState.success
        : undefined;

  if (!me) {
    return (
      <Host
        alignment="center"
        seedColor={Colors.primary}
        style={{ flex: 1, backgroundColor: Colors.background }}
      >
        <SkeletonProfile />
      </Host>
    );
  }

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="checkmark.circle.fill"
          onPress={submitSave}
          disabled={!hasChanges || isSaving || !!pendingEmail}
          tintColor={Colors.primary}
          accessibilityLabel="Save"
        />
      </Stack.Toolbar>

      <Host
        seedColor={Colors.primary}
        style={{ flex: 1, backgroundColor: Colors.background }}
        modifiers={scenePrivacy}
      >
        <ScrollView
          modifiers={[
            scrollDismissesKeyboard("interactively"),
            defaultScrollAnchorForRole("center", "sizeChanges"),
          ]}
        >
          <VStack
            spacing={20}
            alignment="leading"
            modifiers={[padding({ horizontal: 24, top: 24, bottom: 40 })]}
          >
            <AvatarPickerRow
              me={me}
              isGuest={isGuest}
              avatarPicker={avatarPicker}
              setAvatarPicker={setAvatarPicker}
              avatarUpdating={avatarUpdating}
              onPick={pickAvatar}
              onRemove={removeAvatar}
            />

            {error ? <ErrorText>{error}</ErrorText> : null}
            {error && lastAction === "avatar" && offerCameraSettings ? (
              <SecondaryButton label="Open Settings" onPress={openCameraSettings} />
            ) : null}
            {success && !pendingEmail ? <SuccessText>{success}</SuccessText> : null}

            {pendingEmail ? (
              <EmailOtpVerify
                pendingEmail={pendingEmail}
                code={otp}
                codeState={otpCodeState}
                onCodeChange={setOtp}
                onVerify={submitOtp}
                onCancel={() => {
                  setPendingEmail(null);
                  setOtp("");
                  fields.email.set(me.email);
                }}
                isVerifying={isVerifying}
                invalidCode={!!otpError}
              />
            ) : (
              <>
                <ProfileFields
                  nameState={fields.name.native}
                  usernameState={fields.username.native}
                  emailState={fields.email.native}
                  bioState={fields.bio.native}
                  onNameChange={fields.name.setValue}
                  onUsernameChange={fields.username.setValue}
                  onEmailChange={fields.email.setValue}
                  onBioChange={fields.bio.setValue}
                  isSaving={isSaving}
                  emailFeatures={emailFeatures}
                  isGuest={isGuest}
                  createdAt={me.createdAt}
                  hasChanges={hasChanges}
                  onSave={submitSave}
                />

                {isGuest ? (
                  <SecondaryButton
                    label="Create an account"
                    onPress={() => router.push("/auth/sign-up")}
                    inputLabels={["Create an account", "Sign up"]}
                  />
                ) : (
                  <AccountActions
                    hasPassword={hasPasswordResult}
                    hasPasskeys={providers?.passkeys === true}
                    canResetPassword={emailFeatures}
                    onSignOut={submitSignOut}
                  />
                )}
              </>
            )}
          </VStack>
        </ScrollView>
      </Host>
    </>
  );
}

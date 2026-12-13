import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { Host, ScrollView, VStack, Text, useNativeState } from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  accessibilityLabel,
  defaultScrollAnchorForRole,
  disabled,
  foregroundStyle,
  frame,
  padding,
  scrollDismissesKeyboard,
  textContentType,
} from "@expo/ui/swift-ui/modifiers";

import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { refreshConvexAuth } from "@/lib/convex-auth";
import { PasswordField, type PasswordFieldRef } from "@/components/auth/password-field";
import { CapsuleTextField } from "@/components/ui/capsule-text-field";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { HelperText } from "@/components/ui/helper-text";
import { PlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { ErrorText } from "@/components/ui/status-text";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { LabeledField } from "@/components/ui/labeled-field";
import { Colors } from "@/constants/theme";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useDynamicFont } from "@/lib/dynamic-font";
import { UNEXPECTED_ERROR, fail, succeed } from "@/lib/form-result";
import { PASSWORD_MIN_LENGTH } from "@/convex/constants";
import { changePasswordSchema, firstError } from "@/lib/schemas";

type ChangePasswordState = { error?: string; ok?: boolean };
const initialState: ChangePasswordState = {};

async function changePassword(current: string, next: string): Promise<ChangePasswordState> {
  try {
    const res = await authClient.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    });
    if (res.error) {
      return fail(res.error.message ?? "Failed to change password");
    }
    refreshConvexAuth();
    succeed("Password changed. Other sessions have been signed out.");
    return { ok: true };
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

export default function ChangePasswordScreen() {
  const me = useQuery(api.users.getMe);
  const [email, setEmail] = useState<string | null>(null);
  if (me && me.email !== email) setEmail(me.email);
  if (!email) return <LoadingScreen />;
  return <ChangePasswordForm email={email} />;
}

function ChangePasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const dfont = useDynamicFont();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const emailState = useNativeState(email);
  const nextRef = useRef<PasswordFieldRef>(null);
  const confirmRef = useRef<PasswordFieldRef>(null);

  const [state, submit, isPending] = useActionState<ChangePasswordState, void>(async () => {
    const parsed = changePasswordSchema.safeParse({
      current,
      password: next,
      confirmPassword: confirm,
    });
    if (!parsed.success) return fail(firstError(parsed)!);
    return changePassword(current, next);
  }, initialState);

  const hasInput = current.length > 0 || next.length > 0 || confirm.length > 0;
  const { pendingNavAction, discard, dismiss } = useUnsavedChanges(hasInput && !state.ok);

  useEffect(() => {
    if (state.ok) router.back();
  }, [state.ok, router]);

  return (
    <Host
      alignment="center"
      seedColor={Colors.primary}
      style={{ flex: 1, backgroundColor: Colors.background }}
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
          <VStack spacing={6} alignment="leading">
            <Text
              modifiers={[
                dfont({ size: 28, weight: "bold" }),
                accessibilityAddTraits(["isHeader"]),
              ]}
            >
              Change password
            </Text>
            <Text modifiers={[dfont({ size: 14 }), foregroundStyle(Colors.mutedForeground)]}>
              Other devices will be signed out.
            </Text>
          </VStack>

          <LabeledField label="Account">
            <CapsuleTextField
              text={emailState}
              modifiers={[
                foregroundStyle(Colors.mutedForeground),
                textContentType("username"),
                disabled(true),
                accessibilityLabel("Account email"),
              ]}
            />
          </LabeledField>

          <LabeledField label="Current password">
            <PasswordField
              onTextChange={setCurrent}
              onSubmit={() => nextRef.current?.focus()}
              disabled={isPending}
              submitLabelType="next"
              accessibilityLabel="Current password"
              accessibilityHint="Enter your current password"
            />
          </LabeledField>

          <LabeledField label="New password">
            <PasswordField
              ref={nextRef}
              onTextChange={setNext}
              onSubmit={() => confirmRef.current?.focus()}
              contentType="newPassword"
              disabled={isPending}
              submitLabelType="next"
              accessibilityLabel="New password"
              accessibilityHint={`Choose a new password with at least ${PASSWORD_MIN_LENGTH} characters`}
            />
            <HelperText>{`At least ${PASSWORD_MIN_LENGTH} characters.`}</HelperText>
          </LabeledField>

          <LabeledField label="Confirm new password">
            <PasswordField
              ref={confirmRef}
              onTextChange={setConfirm}
              onSubmit={() => startTransition(() => submit())}
              contentType="newPassword"
              disabled={isPending}
              accessibilityLabel="Confirm new password"
              accessibilityHint="Re-enter the new password to confirm"
            />
          </LabeledField>

          {state.error ? <ErrorText>{state.error}</ErrorText> : null}

          <ProminentButton
            label={isPending ? "Updating..." : "Update password"}
            onPress={() => startTransition(() => submit())}
            disabled={isPending}
          />

          <VStack alignment="center" modifiers={[frame({ maxWidth: Infinity })]}>
            <PlainButton label="Cancel" onPress={() => router.back()} disabled={isPending} />
          </VStack>
        </VStack>
      </ScrollView>

      <DiscardChangesDialog
        message="Your password entries will be lost."
        pendingNavAction={pendingNavAction}
        onDiscard={discard}
        onDismiss={dismiss}
      />
    </Host>
  );
}

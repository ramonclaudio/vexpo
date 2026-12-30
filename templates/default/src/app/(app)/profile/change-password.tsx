import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";
import { useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { refreshConvexAuth } from "@/lib/convex-auth";
import {
  PasswordField,
  withoutStrongPassword,
  type TextInputRef,
} from "@/components/auth/password-field";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { CenteredPlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { ErrorText } from "@/components/ui/status-text";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { LabeledField } from "@/components/ui/labeled-field";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";

import { UNEXPECTED_ERROR, fail, succeed, type FormState } from "@/lib/form-result";
import { parseChangePassword } from "@/lib/validation";
import { Page, PageTitle } from "@/components/ui/page";
import { AccountField, NewPasswordFields } from "@/components/auth/fields";

type ChangePasswordState = FormState & { ok?: boolean };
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
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const nextRef = useRef<TextInputRef>(null);

  const [state, submit, isPending] = useActionState<ChangePasswordState, void>(async () => {
    const parsed = parseChangePassword({
      current,
      password: next,
      confirmPassword: confirm,
    });
    if (!parsed.success) return fail(parsed.error);
    return changePassword(current, next);
  }, initialState);

  const hasInput = current.length > 0 || next.length > 0 || confirm.length > 0;
  const { pendingNavAction, discard, dismiss } = useUnsavedChanges(hasInput && !state.ok);

  useEffect(() => {
    if (state.ok) router.back();
  }, [state.ok, router]);

  return (
    <Page
      top={24}
      footer={
        <DiscardChangesDialog
          message="Your password entries will be lost."
          pendingNavAction={pendingNavAction}
          onDiscard={discard}
          onDismiss={dismiss}
        />
      }
    >
      <PageTitle subtitle="Other devices will be signed out." subtitleSize={14}>
        Change password
      </PageTitle>

      <AccountField email={email} />

      <LabeledField label="Current password">
        <PasswordField
          onChangeText={setCurrent}
          autoComplete={withoutStrongPassword("current-password")}
          onSubmitEditing={() => nextRef.current?.focus()}
          disabled={isPending}
          returnKeyType="next"
          accessibilityLabel="Current password"
          hint="Enter your current password"
        />
      </LabeledField>

      <NewPasswordFields
        ref={nextRef}
        confirmLabel="Confirm new password"
        onChange={setNext}
        onConfirmChange={setConfirm}
        onSubmit={() => startTransition(() => submit())}
        disabled={isPending}
      />

      {state.error ? <ErrorText>{state.error}</ErrorText> : null}

      <ProminentButton
        label={isPending ? "Updating..." : "Update password"}
        onPress={() => startTransition(() => submit())}
        disabled={isPending}
      />

      <CenteredPlainButton label="Cancel" onPress={() => router.back()} disabled={isPending} />
    </Page>
  );
}

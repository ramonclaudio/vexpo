import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Column, useNativeState } from "@expo/ui";

import { authClient } from "@/lib/auth-client";
import { parseResetPassword } from "@/lib/validation";
import BrandIcon from "@/components/ui/brand-icon";
import type { TextInputRef } from "@/components/auth/password-field";
import { OtpField } from "@/components/ui/otp-field";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { CenteredPlainButton, PlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ErrorText } from "@/components/ui/status-text";
import { LabeledField } from "@/components/ui/labeled-field";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { UNEXPECTED_ERROR, fail, succeed, type FormState } from "@/lib/form-result";
import { otpErrorInfo } from "@/lib/otp-errors";
import { wasOtpRequested } from "@/lib/otp-requests";
import { useColors } from "@/hooks/use-theme";

import { Page, PageTitle } from "@/components/ui/page";
import { AccountField, NewPasswordFields } from "@/components/auth/fields";
import { useRequireEmailFeatures } from "@/hooks/use-require-email-features";

type ResetState = FormState & { ok?: boolean; expired?: boolean; badCode?: boolean };
const initialState: ResetState = {};

function requestedOtp(email: string, otp: string): string {
  return otp && wasOtpRequested(email, "forget-password") ? otp : "";
}

async function resetPassword(email: string, otp: string, password: string): Promise<ResetState> {
  try {
    const response = await authClient.emailOtp.resetPassword({ email, otp, password });

    if (response.error) {
      const info = otpErrorInfo(response.error);
      if (info) {
        return { ...fail(info.message), expired: info.requestNew, badCode: info.badCode };
      }
      return fail(response.error.message ?? "Failed to reset password");
    }
    succeed("Password reset");
    return { ok: true };
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

export default function ResetPasswordScreen() {
  const colors = useColors();
  const router = useRouter();
  const { email = "", otp: rawLinkOtp = "" } = useLocalSearchParams<{
    email: string;
    otp?: string;
  }>();
  const linkOtp = requestedOtp(email, rawLinkOtp);
  useRequireEmailFeatures();

  const otpState = useNativeState(linkOtp);
  const [otp, setOtp] = useState(linkOtp);
  const [prevLinkOtp, setPrevLinkOtp] = useState(linkOtp);
  if (linkOtp !== prevLinkOtp) {
    setPrevLinkOtp(linkOtp);
    if (linkOtp) setOtp(linkOtp);
  }
  useEffect(() => {
    if (linkOtp) otpState.set(linkOtp);
  }, [linkOtp, otpState]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const newPasswordRef = useRef<TextInputRef>(null);

  const [state, submit, isPending] = useActionState<ResetState, void>(async () => {
    if (!email) {
      return { ...fail("Missing email. Start over from forgot password."), expired: true };
    }

    const parsed = parseResetPassword({ email, otp, password, confirmPassword });
    if (!parsed.success) {
      return fail(parsed.error);
    }

    return resetPassword(parsed.data.email, parsed.data.otp, parsed.data.password);
  }, initialState);

  const hasInput = otp !== linkOtp || password.length > 0 || confirmPassword.length > 0;
  const { pendingNavAction, discard, dismiss } = useUnsavedChanges(hasInput && !state.ok);

  if (state.ok) {
    return (
      <Page centered alignment="center" spacing={16}>
        <Icon name="checkmark.circle.fill" size={56} color={colors.success} />
        <Text header size={28} weight="bold" align="center">
          Password reset!
        </Text>
        <Text size={15} color={colors.mutedForeground} align="center">
          Your password has been reset. You can now sign in with your new password.
        </Text>
        <ProminentButton
          label="Sign in"
          onPress={() => {
            router.dismissTo("/auth/sign-in");
          }}
        />
      </Page>
    );
  }

  return (
    <Page
      footer={
        <DiscardChangesDialog
          message="Your password entries will be lost."
          pendingNavAction={pendingNavAction}
          onDiscard={discard}
          onDismiss={dismiss}
        />
      }
    >
      <BrandIcon />
      <PageTitle subtitle={`Enter the 6‑digit code sent to ${email} and choose a new password.`}>
        Reset password
      </PageTitle>

      <AccountField email={email} />

      {state.error && (
        <Column spacing={8}>
          <ErrorText>{state.error}</ErrorText>
          {state.expired && (
            <PlainButton
              label="Request a new code"
              weight="regular"
              color={colors.foreground}
              onPress={() => {
                router.dismissTo("/auth/forgot-password");
              }}
            />
          )}
        </Column>
      )}

      <LabeledField label="Verification code">
        <OtpField
          text={otpState}
          hint="Enter the 6 digit code sent to your email"
          onChange={setOtp}
          onVerify={() => newPasswordRef.current?.focus()}
          returnKeyType="next"
          isVerifying={isPending}
          invalidCode={state.badCode === true}
        />
      </LabeledField>

      <NewPasswordFields
        ref={newPasswordRef}
        confirmLabel="Confirm password"
        onChange={setPassword}
        onConfirmChange={setConfirmPassword}
        onSubmit={() => startTransition(() => submit())}
        disabled={isPending}
      />

      <ProminentButton
        label={isPending ? "Resetting..." : "Reset password"}
        onPress={() => startTransition(() => submit())}
        disabled={isPending}
      />

      <CenteredPlainButton
        label="Back to sign in"
        onPress={() => router.dismissTo("/auth/sign-in")}
        disabled={isPending}
      />
    </Page>
  );
}

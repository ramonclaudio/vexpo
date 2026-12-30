import { startTransition, useActionState, useState } from "react";
import { Column, Row, useNativeState } from "@expo/ui";
import { accessibilityElement } from "@expo/ui/swift-ui/modifiers";
import { OtpField } from "@/components/ui/otp-field";

import { authClient } from "@/lib/auth-client";
import { claimPasswordFor, releaseClaimPassword } from "@/lib/claim-password";
import { Icon } from "@/components/ui/icon";
import { Page } from "@/components/ui/page";
import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";
import { PlainButton, ProminentButton, SecondaryButton } from "@/components/ui/capsule-button";
import { ErrorText } from "@/components/ui/status-text";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { BackHandler } from "@/components/ui/back-handler";
import { logSignIn } from "@/lib/events";
import { fail, succeed, type FormState } from "@/lib/form-result";
import { otpErrorInfo } from "@/lib/otp-errors";
import { recordOtpRequest } from "@/lib/otp-requests";

export type OtpFlow = "verify-email" | "sign-in";

type OtpVerificationProps = {
  email: string;
  onBack: () => void;
  flow?: OtpFlow;
  initialOtp?: string;
};

type OtpState = FormState & { ok?: boolean; badCode?: boolean };
const initialState: OtpState = {};

async function verifyCode(
  email: string,
  code: string,
  isSignIn: boolean,
  wasGuest: boolean,
): Promise<OtpState> {
  try {
    const password = claimPasswordFor(email);
    const proof: { email: string; otp: string; password?: string } = {
      email,
      otp: code,
      ...(password ? { password } : {}),
    };
    const response = isSignIn
      ? await authClient.signIn.emailOtp({ email, otp: code })
      : await authClient.emailOtp.verifyEmail(proof);

    if (response.error) {
      const info = otpErrorInfo(response.error);
      if (info) return { ...fail(info.message), badCode: info.badCode };
      return { ...fail("Invalid or expired code. Please try again."), badCode: true };
    }

    releaseClaimPassword();
    if (isSignIn) logSignIn("otp", wasGuest);
    if (isSignIn) succeed("Signed in");
    else if (password) succeed("Email verified");
    else succeed("Email verified. Use Forgot password to set a password.");
    return { ok: true };
  } catch {
    return {
      ...fail(
        isSignIn ? "Sign in failed. Please try again." : "Verification failed. Please try again.",
      ),
      badCode: true,
    };
  }
}

async function resendCode(email: string, isSignIn: boolean): Promise<OtpState> {
  const type = isSignIn ? "sign-in" : "email-verification";
  try {
    const response = await authClient.emailOtp.sendVerificationOtp({ email, type });
    if (response.error) {
      return fail(
        otpErrorInfo(response.error)?.message ?? "Failed to send code. Please try again.",
      );
    }
    recordOtpRequest(email, type);
    succeed("New verification code sent");
    return { ok: true };
  } catch {
    return fail("Failed to send code. Please try again.");
  }
}

export function OtpVerification({
  email,
  onBack,
  flow = "verify-email",
  initialOtp = "",
}: OtpVerificationProps) {
  const colors = useColors();
  const otpState = useNativeState(initialOtp);
  const [otp, setOtp] = useState(initialOtp);
  const [lastAction, setLastAction] = useState<"verify" | "resend">("verify");
  const isSignIn = flow === "sign-in";
  const { isGuest, hasAccount } = useAuthStatus();

  const [verifyState, verify, isVerifying] = useActionState<OtpState, void>(async () => {
    const code = otpState.get();
    if (code.length !== 6) {
      return { ...fail("Please enter the 6‑digit code"), badCode: true };
    }
    return verifyCode(email.trim(), code, isSignIn, isGuest);
  }, initialState);

  const [resendState, resend, isResending] = useActionState<OtpState, void>(
    () => resendCode(email.trim(), isSignIn),
    initialState,
  );

  const runVerify = () => {
    setLastAction("verify");
    startTransition(() => verify());
  };
  const runResend = () => {
    setLastAction("resend");
    startTransition(() => resend());
  };

  const error = lastAction === "resend" ? resendState.error : verifyState.error;
  const invalidCode = lastAction === "verify" && verifyState.badCode === true;

  const verifyLabel = (() => {
    if (isVerifying) return isSignIn ? "Signing in..." : "Verifying...";
    return isSignIn ? "Sign in" : "Verify";
  })();

  return (
    <Page spacing={16} alignment="center">
      <BackHandler onBack={onBack} />
      <Icon name={isSignIn ? "lock.shield" : "envelope.badge"} size={56} color={colors.primary} />

      <Text header size={28} weight="bold" align="center">
        {isSignIn ? "Sign in with code" : "Verify your email"}
      </Text>

      <Column spacing={4} alignment="center" modifiers={[accessibilityElement("combine")]}>
        <Text size={15} color={colors.mutedForeground} align="center">
          Enter the 6‑digit code sent to
        </Text>
        <Text size={15} weight="semibold">
          {email}
        </Text>
      </Column>

      {error && <ErrorText>{error}</ErrorText>}

      <Column spacing={12} style={{ width: "100%" }}>
        <OtpField
          text={otpState}
          hint="Enter the 6 digit code sent to your email"
          onChange={setOtp}
          onVerify={runVerify}
          isVerifying={isVerifying}
          invalidCode={invalidCode}
        />

        <ProminentButton
          label={verifyLabel}
          onPress={runVerify}
          disabled={isVerifying || hasAccount || otp.length !== 6}
        />

        <SecondaryButton
          label={isResending ? "Sending..." : "Resend code"}
          onPress={runResend}
          disabled={isResending || hasAccount}
          filled={false}
        />
      </Column>

      <Row alignment="center" spacing={8} style={{ paddingTop: 8 }}>
        <Text size={14} color={colors.mutedForeground}>
          Wrong email?
        </Text>
        <PlainButton label="Go back" color={colors.foreground} onPress={onBack} />
      </Row>
    </Page>
  );
}

import { startTransition, useActionState, useState } from "react";
import {
  Host,
  ScrollView,
  VStack,
  HStack,
  Text,
  Button,
  Image,
  useNativeState,
} from "@expo/ui/swift-ui";
import {
  foregroundStyle,
  buttonStyle,
  contentShape,
  disabled,
  multilineTextAlignment,
  padding,
  frame,
  shapes,
  accessibilityAddTraits,
  accessibilityElement,
  accessibilityHidden,
  defaultScrollAnchorForRole,
  dynamicTypeSize,
  scrollDismissesKeyboard,
} from "@expo/ui/swift-ui/modifiers";
import { OtpField } from "@/components/ui/otp-field";
import { useDynamicFont } from "@/lib/dynamic-font";
import { ButtonTokens, TouchTarget } from "@/constants/layout";
import { DynamicType } from "@/constants/ui";

import { authClient } from "@/lib/auth-client";
import { claimPasswordFor, releaseClaimPassword } from "@/lib/claim-password";
import { Colors } from "@/constants/theme";
import { ProminentButton } from "@/components/ui/capsule-button";
import { ErrorText } from "@/components/ui/status-text";
import { readableWidth } from "@/components/ui/page";
import { useAuthStatus } from "@/hooks/use-auth-status";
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
  const dfont = useDynamicFont();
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
    <Host seedColor={Colors.primary} style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScrollView
        modifiers={[
          scrollDismissesKeyboard("interactively"),
          defaultScrollAnchorForRole("center", "sizeChanges"),
        ]}
      >
        <VStack
          spacing={16}
          alignment="center"
          modifiers={[padding({ horizontal: 24, top: 60, bottom: 40 }), ...readableWidth]}
        >
          <Image
            systemName={isSignIn ? "lock.shield" : "envelope.badge"}
            color={Colors.primary}
            modifiers={[
              dfont({ size: 56 }),
              dynamicTypeSize({ max: DynamicType.control }),
              accessibilityHidden(true),
            ]}
          />

          <Text
            modifiers={[
              dfont({ size: 28, weight: "bold" }),
              multilineTextAlignment("center"),
              accessibilityAddTraits(["isHeader"]),
            ]}
          >
            {isSignIn ? "Sign in with code" : "Verify your email"}
          </Text>

          <VStack spacing={4} alignment="center" modifiers={[accessibilityElement("combine")]}>
            <Text
              modifiers={[
                dfont({ size: 15 }),
                foregroundStyle(Colors.mutedForeground),
                multilineTextAlignment("center"),
              ]}
            >
              Enter the 6‑digit code sent to
            </Text>
            <Text modifiers={[dfont({ size: 15, weight: "semibold" })]}>{email}</Text>
          </VStack>

          {error && <ErrorText>{error}</ErrorText>}

          <VStack spacing={12} modifiers={[frame({ maxWidth: Infinity })]}>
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

            <Button
              modifiers={[
                buttonStyle("plain"),
                frame({ maxWidth: Infinity }),
                disabled(isResending || hasAccount),
              ]}
              onPress={runResend}
            >
              <Text
                modifiers={[
                  frame({ maxWidth: Infinity, minHeight: ButtonTokens.height }),
                  contentShape(shapes.rectangle()),
                  multilineTextAlignment("center"),
                  dfont({ size: ButtonTokens.fontSize, weight: ButtonTokens.secondaryFontWeight }),
                  foregroundStyle(Colors.primary),
                ]}
              >
                {isResending ? "Sending..." : "Resend code"}
              </Text>
            </Button>
          </VStack>

          <HStack modifiers={[padding({ top: 8 })]}>
            <Text modifiers={[dfont({ size: 14 }), foregroundStyle(Colors.mutedForeground)]}>
              Wrong email?
            </Text>
            <Button
              label="Go back"
              modifiers={[
                buttonStyle("plain"),
                dfont({ size: 14, weight: "semibold" }),
                frame({ minHeight: TouchTarget.min }),
                contentShape(shapes.rectangle()),
              ]}
              onPress={() => {
                onBack();
              }}
            />
          </HStack>
        </VStack>
      </ScrollView>
    </Host>
  );
}

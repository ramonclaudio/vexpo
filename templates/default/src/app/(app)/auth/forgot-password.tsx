import { startTransition, useActionState, useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { useNavigation, useRouter } from "expo-router";

import { api } from "@/convex/_generated/api";
import { Host, ScrollView, VStack, Text } from "@expo/ui/swift-ui";
import {
  autocorrectionDisabled,
  foregroundStyle,
  disabled,
  keyboardType,
  onSubmit,
  submitLabel,
  textContentType,
  textInputAutocapitalization,
  padding,
  frame,
  scrollDismissesKeyboard,
  accessibilityAddTraits,
  accessibilityLabel,
  accessibilityHint,
} from "@expo/ui/swift-ui/modifiers";
import { useDynamicFont } from "@/lib/dynamic-font";

import { authClient } from "@/lib/auth-client";
import { firstError, forgotPasswordSchema } from "@/lib/schemas";
import BrandIcon from "@/components/ui/brand-icon";
import { CapsuleTextField } from "@/components/ui/capsule-text-field";
import { PlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { LabeledField } from "@/components/ui/labeled-field";
import { ErrorText } from "@/components/ui/status-text";
import { announce } from "@/lib/a11y";
import { UNEXPECTED_ERROR, fail, succeed } from "@/lib/form-result";
import { recordOtpRequest } from "@/lib/otp-requests";
import { Colors } from "@/constants/theme";

type ForgotState = { error?: string };
const initialState: ForgotState = {};

const RESET_UNAVAILABLE = __DEV__
  ? "Password reset is unavailable until email verification is set up. See the Resend setup in the README."
  : "Password reset isn't available.";

async function sendResetCode(email: string): Promise<ForgotState> {
  try {
    const response = await authClient.emailOtp.requestPasswordReset({ email });

    if (response.error) {
      return fail(response.error.message ?? "Failed to send reset code");
    }
    recordOtpRequest(email, "forget-password");
    succeed("Reset code sent");
    return {};
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const dfont = useDynamicFont();
  const [email, setEmail] = useState("");
  const providers = useQuery(api.auth.getEnabledProviders);

  useEffect(() => {
    if (providers !== undefined && providers.emailFeatures === false) {
      announce(RESET_UNAVAILABLE);
      router.replace("/auth/sign-in");
    }
  }, [providers, router]);

  const [state, submit, isPending] = useActionState<ForgotState, void>(async () => {
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      return fail(firstError(parsed)!);
    }

    const result = await sendResetCode(parsed.data.email);
    if (result.error) return result;
    if (!navigation.isFocused()) return {};
    router.push({ pathname: "/auth/reset-password", params: { email: parsed.data.email } });
    return {};
  }, initialState);

  return (
    <Host seedColor={Colors.primary} style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScrollView modifiers={[scrollDismissesKeyboard("interactively")]}>
        <VStack
          spacing={20}
          alignment="leading"
          modifiers={[padding({ horizontal: 24, top: 60, bottom: 40 })]}
        >
          <BrandIcon />

          <VStack spacing={6} alignment="leading">
            <Text
              modifiers={[
                dfont({ size: 28, weight: "bold" }),
                accessibilityAddTraits(["isHeader"]),
              ]}
            >
              Reset your password
            </Text>
            <Text modifiers={[dfont({ size: 16 }), foregroundStyle(Colors.mutedForeground)]}>
              Enter your email and we&apos;ll send you a 6‑digit code.
            </Text>
          </VStack>

          {state.error && <ErrorText>{state.error}</ErrorText>}

          <LabeledField label="Email">
            <CapsuleTextField
              placeholder="you@example.com"
              onTextChange={setEmail}
              modifiers={[
                keyboardType("email-address"),
                autocorrectionDisabled(),
                textInputAutocapitalization("never"),
                textContentType("username"),
                onSubmit(() => startTransition(() => submit())),
                disabled(isPending),
                submitLabel("send"),
                accessibilityLabel("Email address"),
                accessibilityHint("Enter the email address for your account"),
              ]}
            />
          </LabeledField>

          <ProminentButton
            label={isPending ? "Sending..." : "Send reset code"}
            onPress={() => startTransition(() => submit())}
            disabled={isPending}
          />

          <VStack alignment="center" modifiers={[frame({ maxWidth: Infinity })]}>
            <PlainButton
              label="Back to sign in"
              onPress={() => router.back()}
              disabled={isPending}
            />
          </VStack>
        </VStack>
      </ScrollView>
    </Host>
  );
}

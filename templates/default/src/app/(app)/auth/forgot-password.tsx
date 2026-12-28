import { startTransition, useActionState, useState } from "react";
import { useNavigation, useRouter } from "expo-router";

import { authClient } from "@/lib/auth-client";
import { firstError, forgotPasswordSchema } from "@/lib/schemas";
import BrandIcon from "@/components/ui/brand-icon";
import { CenteredPlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { LabeledField } from "@/components/ui/labeled-field";
import { ErrorText } from "@/components/ui/status-text";
import { UNEXPECTED_ERROR, fail, succeed } from "@/lib/form-result";
import { recordOtpRequest } from "@/lib/otp-requests";
import { Page, PageTitle } from "@/components/ui/page";
import { EmailField } from "@/components/auth/fields";
import { useRequireEmailFeatures } from "@/hooks/use-require-email-features";

type ForgotState = { error?: string };
const initialState: ForgotState = {};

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
  const [email, setEmail] = useState("");
  useRequireEmailFeatures();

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
    <Page anchored={false}>
      <BrandIcon />
      <PageTitle subtitle="Enter your email and we'll send you a 6‑digit code.">
        Reset your password
      </PageTitle>

      {state.error && <ErrorText>{state.error}</ErrorText>}

      <LabeledField label="Email">
        <EmailField
          onTextChange={setEmail}
          onSubmit={() => startTransition(() => submit())}
          submit="send"
          disabled={isPending}
        />
      </LabeledField>

      <ProminentButton
        label={isPending ? "Sending..." : "Send reset code"}
        onPress={() => startTransition(() => submit())}
        disabled={isPending}
      />

      <CenteredPlainButton
        label="Back to sign in"
        onPress={() => router.back()}
        disabled={isPending}
      />
    </Page>
  );
}

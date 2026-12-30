import { startTransition, useActionState, useState } from "react";
import { Column, useNativeState } from "@expo/ui";

import { PlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { CapsuleTextField } from "@/components/ui/capsule-text-field";
import { OtpField } from "@/components/ui/otp-field";
import { ErrorText } from "@/components/ui/status-text";
import { Icon } from "@/components/ui/icon";
import { Page } from "@/components/ui/page";
import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { BackHandler } from "@/components/ui/back-handler";
import { authClient } from "@/lib/auth-client";
import { logSignIn, type AuthMethod } from "@/lib/events";
import { UNEXPECTED_ERROR, fail, succeed, type FormState } from "@/lib/form-result";
import { twoFactorError } from "@/lib/two-factor";

const initialState: FormState = {};

async function verify(
  code: string,
  isBackup: boolean,
  method: AuthMethod,
  wasGuest: boolean,
): Promise<FormState> {
  try {
    const response = isBackup
      ? await authClient.twoFactor.verifyBackupCode({ code })
      : await authClient.twoFactor.verifyTotp({ code });
    if (response.error) return fail(twoFactorError(response.error));
    logSignIn(method, wasGuest);
    succeed("Signed in");
    return {};
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

export function TwoFactorChallenge({ method, onBack }: { method: AuthMethod; onBack: () => void }) {
  const colors = useColors();
  const { isGuest, hasAccount } = useAuthStatus();
  const totpState = useNativeState("");
  const [totp, setTotp] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [isBackup, setIsBackup] = useState(false);
  const code = isBackup ? backupCode.trim() : totp;
  const isComplete = isBackup ? code.length > 0 : code.length === 6;

  const [state, submit, isPending] = useActionState<FormState, void>(
    () => verify(code, isBackup, method, isGuest),
    initialState,
  );
  const run = () => {
    if (isComplete) startTransition(() => submit());
  };

  return (
    <Page spacing={16} alignment="center">
      <BackHandler
        onBack={() => {
          if (!isPending) onBack();
        }}
      />
      <Icon name="lock.shield" size={56} color={colors.primary} />
      <Text header size={28} weight="bold" align="center">
        Two-factor code
      </Text>
      <Text size={15} color={colors.mutedForeground} align="center">
        {isBackup
          ? "Enter one of the backup codes you saved. Each works once."
          : "Enter the 6‑digit code from your authenticator app."}
      </Text>

      {state.error && <ErrorText>{state.error}</ErrorText>}

      <Column spacing={12} style={{ width: "100%" }}>
        {isBackup ? (
          <CapsuleTextField
            placeholder="xxxxx-xxxxx"
            onChangeText={setBackupCode}
            autoFocus
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={run}
            editable={!isPending}
            accessibilityLabel="Backup code"
          />
        ) : (
          <OtpField
            text={totpState}
            hint="Enter the 6 digit code from your authenticator app"
            onChange={setTotp}
            onVerify={run}
            isVerifying={isPending}
            invalidCode={!!state.error}
          />
        )}
        <ProminentButton
          label={isPending ? "Signing in..." : "Sign in"}
          onPress={run}
          disabled={isPending || hasAccount || !isComplete}
        />
      </Column>

      <PlainButton
        label={isBackup ? "Use your authenticator app" : "Use a backup code"}
        onPress={() => setIsBackup(!isBackup)}
        disabled={isPending}
      />
      <PlainButton label="Back to sign in" onPress={onBack} disabled={isPending} />
    </Page>
  );
}

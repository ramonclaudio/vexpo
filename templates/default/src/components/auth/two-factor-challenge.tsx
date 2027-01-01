import { startTransition, useActionState, useState } from "react";
import { Host, Image, ScrollView, Text, VStack, useNativeState } from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  accessibilityHidden,
  accessibilityLabel,
  autocorrectionDisabled,
  defaultScrollAnchorForRole,
  disabled,
  dynamicTypeSize,
  foregroundStyle,
  frame,
  multilineTextAlignment,
  onSubmit,
  padding,
  scrollDismissesKeyboard,
  submitLabel,
  textInputAutocapitalization,
} from "@expo/ui/swift-ui/modifiers";

import { PlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { CapsuleTextField } from "@/components/ui/capsule-text-field";
import { OtpField } from "@/components/ui/otp-field";
import { ErrorText } from "@/components/ui/status-text";
import { readableWidth } from "@/components/ui/page";
import { Colors } from "@/constants/theme";
import { DynamicType } from "@/constants/ui";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { authClient } from "@/lib/auth-client";
import { useDynamicFont } from "@/lib/dynamic-font";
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
  const dfont = useDynamicFont();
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
            systemName="lock.shield"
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
            Two-factor code
          </Text>
          <Text
            modifiers={[
              dfont({ size: 15 }),
              foregroundStyle(Colors.mutedForeground),
              multilineTextAlignment("center"),
            ]}
          >
            {isBackup
              ? "Enter one of the backup codes you saved. Each works once."
              : "Enter the 6‑digit code from your authenticator app."}
          </Text>

          {state.error && <ErrorText>{state.error}</ErrorText>}

          <VStack spacing={12} modifiers={[frame({ maxWidth: Infinity })]}>
            {isBackup ? (
              <CapsuleTextField
                placeholder="xxxxx-xxxxx"
                onTextChange={setBackupCode}
                autoFocus
                modifiers={[
                  autocorrectionDisabled(),
                  textInputAutocapitalization("never"),
                  onSubmit(run),
                  submitLabel("done"),
                  disabled(isPending),
                  accessibilityLabel("Backup code"),
                ]}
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
          </VStack>

          <PlainButton
            label={isBackup ? "Use your authenticator app" : "Use a backup code"}
            onPress={() => setIsBackup(!isBackup)}
            disabled={isPending}
          />
          <PlainButton label="Back to sign in" onPress={onBack} disabled={isPending} />
        </VStack>
      </ScrollView>
    </Host>
  );
}

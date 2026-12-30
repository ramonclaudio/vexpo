import { startTransition, useActionState, useState } from "react";
import { openURL } from "expo-linking";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useNativeState } from "@expo/ui";
import { monospacedDigit, textSelection } from "@expo/ui/swift-ui/modifiers";

import { PasswordField } from "@/components/auth/password-field";
import { ProminentButton, SecondaryButton } from "@/components/ui/capsule-button";
import { HelperText } from "@/components/ui/helper-text";
import { LabeledField } from "@/components/ui/labeled-field";
import { OtpField } from "@/components/ui/otp-field";
import { Page, PageTitle } from "@/components/ui/page";
import { ErrorText } from "@/components/ui/status-text";
import { Text } from "@/components/ui/text";
import { useScenePrivacy } from "@/hooks/use-scene-privacy";
import { authClient } from "@/lib/auth-client";
import { refreshConvexAuth } from "@/lib/convex-auth";
import { UNEXPECTED_ERROR, fail, succeed, type FormState } from "@/lib/form-result";
import { accessibilityLabel } from "@/lib/modifiers";
import { setupKey, twoFactorError } from "@/lib/two-factor";

type Step =
  | { kind: "password" }
  | { kind: "setup"; totpURI: string; backupCodes: string[] }
  | { kind: "codes"; backupCodes: string[] };

type Action = "enable" | "verify" | "newCodes" | "disable";

const CLIPBOARD_LIFE_MS = 5 * 60_000;

export default function TwoFactorScreen() {
  const router = useRouter();
  const scenePrivacy = useScenePrivacy();
  const { data: session } = authClient.useSession();
  const isOn = session?.user.twoFactorEnabled === true;
  const [step, setStep] = useState<Step>({ kind: "password" });
  const [password, setPassword] = useState("");
  const codeState = useNativeState("");
  const [code, setCode] = useState("");

  const actions: Record<Action, () => Promise<FormState>> = {
    enable: async () => {
      const { data, error } = await authClient.twoFactor.enable({ password });
      if (error) return fail(twoFactorError(error));
      if (data.method !== "totp") return fail(UNEXPECTED_ERROR);
      setStep({ kind: "setup", totpURI: data.totpURI, backupCodes: data.backupCodes });
      return {};
    },
    verify: async () => {
      const { error } = await authClient.twoFactor.verifyTotp({ code });
      if (error) return fail(twoFactorError(error));
      refreshConvexAuth();
      succeed("Two-factor is on. Save your backup codes.");
      if (step.kind === "setup") setStep({ kind: "codes", backupCodes: step.backupCodes });
      return {};
    },
    newCodes: async () => {
      const { data, error } = await authClient.twoFactor.generateBackupCodes({ password });
      if (error) return fail(twoFactorError(error));
      succeed("New backup codes created. The old ones no longer work.");
      setStep({ kind: "codes", backupCodes: data.backupCodes });
      return {};
    },
    disable: async () => {
      const { error } = await authClient.twoFactor.disable({ password });
      if (error) return fail(twoFactorError(error));
      refreshConvexAuth();
      succeed("Two-factor is off");
      router.back();
      return {};
    },
  };
  const [state, submit, isPending] = useActionState<FormState, Action>(async (_, action) => {
    try {
      return await actions[action]();
    } catch {
      return fail(UNEXPECTED_ERROR);
    }
  }, {});
  const run = (action: Action) => startTransition(() => submit(action));

  const copy = async (text: string, announcement: string) => {
    await Clipboard.setStringAsync(text, {
      android: { isSensitive: true },
      ios: { expiresAt: new Date(Date.now() + CLIPBOARD_LIFE_MS) },
    });
    succeed(announcement);
  };

  const title =
    step.kind === "codes"
      ? "Save your backup codes"
      : isOn
        ? "Two-factor is on"
        : "Two-factor authentication";
  const subtitle =
    step.kind === "codes"
      ? "If you lose your authenticator app, each of these signs you in once. You won't see them again."
      : step.kind === "setup"
        ? "Add this account to an authenticator app, then enter the code it shows."
        : isOn
          ? "Signing in with your password also asks for a code from your authenticator app."
          : "Signing in with your password will also ask for a code from an authenticator app.";

  return (
    <Page top={24} modifiers={scenePrivacy}>
      <PageTitle subtitle={subtitle} subtitleSize={14}>
        {title}
      </PageTitle>

      {state.error && <ErrorText>{state.error}</ErrorText>}

      {step.kind === "password" && (
        <>
          <LabeledField label="Password">
            <PasswordField
              onChangeText={setPassword}
              onSubmitEditing={() => run(isOn ? "newCodes" : "enable")}
              disabled={isPending}
              accessibilityLabel="Password"
            />
          </LabeledField>
          {isOn ? (
            <>
              <ProminentButton
                label="Get new backup codes"
                onPress={() => run("newCodes")}
                disabled={isPending || !password}
              />
              <SecondaryButton
                label="Turn off two-factor"
                destructive
                onPress={() => run("disable")}
                disabled={isPending || !password}
              />
            </>
          ) : (
            <ProminentButton
              label={isPending ? "Checking..." : "Continue"}
              onPress={() => run("enable")}
              disabled={isPending || !password}
            />
          )}
        </>
      )}

      {step.kind === "setup" && (
        <>
          <SecondaryButton
            label="Open authenticator app"
            onPress={() => {
              openURL(step.totpURI).catch(() => {
                fail("No authenticator app opened. Copy the setup key instead.");
              });
            }}
          />
          <SecondaryButton
            label="Copy setup key"
            onPress={() => void copy(setupKey(step.totpURI), "Setup key copied")}
          />
          <OtpField
            text={codeState}
            hint="Enter the 6 digit code from your authenticator app"
            onChange={setCode}
            onVerify={() => run("verify")}
            isVerifying={isPending}
            invalidCode={!!state.error}
          />
          <ProminentButton
            label={isPending ? "Turning on..." : "Turn on two-factor"}
            onPress={() => run("verify")}
            disabled={isPending || code.length !== 6}
          />
        </>
      )}

      {step.kind === "codes" && (
        <>
          <Text
            size={17}
            mono
            modifiers={[
              monospacedDigit(),
              textSelection(true),
              accessibilityLabel(`Backup codes: ${step.backupCodes.join(", ")}`),
            ]}
          >
            {step.backupCodes.join("\n")}
          </Text>
          <HelperText>Keep them in a password manager, not on this phone alone.</HelperText>
          <SecondaryButton
            label="Copy backup codes"
            onPress={() => void copy(step.backupCodes.join("\n"), "Backup codes copied")}
          />
          <ProminentButton label="Done" onPress={() => router.back()} />
        </>
      )}
    </Page>
  );
}

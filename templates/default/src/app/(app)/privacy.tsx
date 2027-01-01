import { useState } from "react";
import Constants from "expo-constants";
import { openSettings, openURL } from "expo-linking";
import { Column } from "@expo/ui";

import { CapsuleRowButton } from "@/components/ui/capsule-row-button";
import { CapsuleToggleRow } from "@/components/ui/capsule-toggle-row";
import { HelperText } from "@/components/ui/helper-text";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { ErrorText, SuccessText } from "@/components/ui/status-text";
import { Page } from "@/components/ui/page";
import { setShareDiagnostics, useShareDiagnostics } from "@/lib/diagnostics";
import { fail, succeed } from "@/lib/form-result";
import { haptics } from "@/lib/haptics";

const { privacyUrl } = (Constants.expoConfig?.extra?.support ?? {}) as { privacyUrl?: string };

export default function PrivacyScreen() {
  const { isGuest } = useAuthStatus();
  const shareDiagnostics = useShareDiagnostics();
  const [consentError, setConsentError] = useState<string | null>(null);
  const [restartNeeded, setRestartNeeded] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);

  const handleOpenPolicy = async (url: string) => {
    setPolicyError(null);
    try {
      await openURL(url);
    } catch {
      setPolicyError(fail("Couldn't open the privacy policy. Please try again.").error);
    }
  };

  const handleOpenSettings = async () => {
    setSettingsError(null);
    try {
      await openSettings();
    } catch {
      setSettingsError(
        fail("Couldn't open Settings. Open the Settings app and find this app there.").error,
      );
    }
  };

  const changeDiagnostics = async (on: boolean) => {
    haptics.selection();
    setConsentError(null);
    setRestartNeeded(false);
    const result = await setShareDiagnostics(on);
    if (result === "failed") {
      setConsentError(fail("Couldn't save that choice. Please try again.").error);
    } else if (result === "next-launch") {
      setRestartNeeded(true);
      succeed("Sharing resumes the next time you open the app");
    }
  };

  return (
    <Page top={24} spacing={12} anchored={false}>
      {privacyUrl ? (
        <CapsuleRowButton
          label="Privacy Policy"
          hint="Opens the policy in your browser"
          systemImage="doc.text.fill"
          onPress={() => handleOpenPolicy(privacyUrl)}
        />
      ) : null}
      {policyError ? <ErrorText>{policyError}</ErrorText> : null}

      <CapsuleRowButton
        label="Camera & Photos"
        hint="Opens this app's page in the Settings app"
        inputLabels={["camera and photos", "camera"]}
        systemImage="camera.fill"
        onPress={handleOpenSettings}
      />
      {settingsError ? <ErrorText>{settingsError}</ErrorText> : null}

      <Column spacing={8} style={{ width: "100%" }}>
        <CapsuleToggleRow
          systemImage="stethoscope"
          label="Share Diagnostics"
          value={shareDiagnostics}
          onChange={changeDiagnostics}
        />
        <HelperText style={{ paddingHorizontal: 8 }}>
          Sends crash reports, performance data, how you use the app and your feedback to the
          developer so problems get fixed.
        </HelperText>
        {restartNeeded ? (
          <SuccessText>Sharing resumes the next time you open the app.</SuccessText>
        ) : null}
        {consentError ? <ErrorText>{consentError}</ErrorText> : null}
      </Column>

      <HelperText style={{ paddingHorizontal: 8, paddingTop: 4 }}>
        {isGuest
          ? "You can discard your guest data at any time from Settings."
          : "You can delete your account at any time from Settings."}
      </HelperText>
    </Page>
  );
}

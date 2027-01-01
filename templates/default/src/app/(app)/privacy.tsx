import { useState } from "react";
import { openSettings } from "expo-linking";
import { Host, ScrollView, VStack } from "@expo/ui/swift-ui";
import { frame, padding } from "@expo/ui/swift-ui/modifiers";

import { CapsuleRowButton } from "@/components/ui/capsule-row-button";
import { CapsuleToggleRow } from "@/components/ui/capsule-toggle-row";
import { HelperText } from "@/components/ui/helper-text";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { ErrorText, SuccessText } from "@/components/ui/status-text";
import { readableWidth } from "@/components/ui/page";
import { Colors } from "@/constants/theme";
import { setShareDiagnostics, useShareDiagnostics } from "@/lib/diagnostics";
import { fail, succeed } from "@/lib/form-result";
import { haptics } from "@/lib/haptics";

export default function PrivacyScreen() {
  const { isGuest } = useAuthStatus();
  const shareDiagnostics = useShareDiagnostics();
  const [consentError, setConsentError] = useState<string | null>(null);
  const [restartNeeded, setRestartNeeded] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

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
    <Host seedColor={Colors.primary} style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScrollView>
        <VStack
          spacing={12}
          alignment="leading"
          modifiers={[padding({ horizontal: 24, top: 24, bottom: 40 }), ...readableWidth]}
        >
          <CapsuleRowButton
            label="Camera & Photos"
            hint="Opens this app's page in the Settings app"
            inputLabels={["camera and photos", "camera"]}
            systemImage="camera.fill"
            onPress={handleOpenSettings}
          />
          {settingsError ? <ErrorText>{settingsError}</ErrorText> : null}

          <VStack spacing={8} alignment="leading" modifiers={[frame({ maxWidth: Infinity })]}>
            <CapsuleToggleRow
              systemImage="stethoscope"
              label="Share Diagnostics"
              value={shareDiagnostics}
              onChange={changeDiagnostics}
            />
            <HelperText modifiers={[padding({ horizontal: 8 })]}>
              Sends crash reports, performance data and feedback to the developer so problems get
              fixed.
            </HelperText>
            {restartNeeded ? (
              <SuccessText>Sharing resumes the next time you open the app.</SuccessText>
            ) : null}
            {consentError ? <ErrorText>{consentError}</ErrorText> : null}
          </VStack>

          <HelperText modifiers={[padding({ horizontal: 8, top: 4 })]}>
            {isGuest
              ? "You can discard your guest data at any time from Settings."
              : "You can delete your account at any time from Settings."}
          </HelperText>
        </VStack>
      </ScrollView>
    </Host>
  );
}

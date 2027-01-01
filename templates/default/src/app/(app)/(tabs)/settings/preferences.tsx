import { Column } from "@expo/ui";
import { useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import { CapsuleToggleRow } from "@/components/ui/capsule-toggle-row";
import { HelperText } from "@/components/ui/helper-text";
import { Page } from "@/components/ui/page";
import { SectionLabel } from "@/components/ui/section-label";
import { SegmentedToggle } from "@/components/ui/segmented-toggle";
import { ErrorText } from "@/components/ui/status-text";
import { haptics } from "@/lib/haptics";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { canReceivePush, useSignInAlerts } from "@/hooks/use-push-notifications";
import { useThemeMode } from "@/hooks/use-theme";
import { useHapticsEnabled } from "@/lib/preferences";

function SignInAlerts() {
  const { isOn, setIsOn, error } = useSignInAlerts();
  return (
    <Column spacing={8} style={{ width: "100%" }}>
      <SectionLabel>NOTIFICATIONS</SectionLabel>
      <CapsuleToggleRow
        systemImage="bell.fill"
        label="Sign-in alerts"
        value={isOn}
        onChange={(on) => {
          haptics.selection();
          void setIsOn(on);
        }}
      />
      <HelperText style={{ paddingHorizontal: 8 }}>
        Tells you when your account signs in on another device.
      </HelperText>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </Column>
  );
}

export default function PreferencesScreen() {
  const { hasAccount } = useAuthStatus();
  const providers = useQuery(api.auth.getEnabledProviders);
  const { mode, setMode } = useThemeMode();
  const [hapticsOn, setHapticsOn] = useHapticsEnabled();

  return (
    <Page top={24} anchored={false}>
      <Column spacing={8} style={{ width: "100%" }}>
        <SectionLabel>APPEARANCE</SectionLabel>
        <SegmentedToggle
          value={mode}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
            { value: "system", label: "System" },
          ]}
          onChange={setMode}
          accessibilityLabel="Appearance"
        />
      </Column>

      <Column spacing={8} style={{ width: "100%" }}>
        <SectionLabel>HAPTICS</SectionLabel>
        <CapsuleToggleRow
          systemImage="iphone.radiowaves.left.and.right"
          label="Haptic feedback"
          value={hapticsOn}
          onChange={(v) => {
            setHapticsOn(v);
            if (v) haptics.selection();
          }}
        />
      </Column>

      {canReceivePush && hasAccount && providers?.push ? <SignInAlerts /> : null}
    </Page>
  );
}

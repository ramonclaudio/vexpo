import { useState } from "react";
import { useRouter } from "expo-router";

import { SecondaryButton } from "@/components/ui/capsule-button";
import { ActionDialog } from "@/components/ui/dialogs";
import { HelperText } from "@/components/ui/helper-text";
import { haptics } from "@/lib/haptics";

export function AccountActions({
  hasPassword,
  hasPasskeys,
  canResetPassword,
  onSignOut,
}: {
  hasPassword: boolean | undefined;
  hasPasskeys: boolean;
  canResetPassword: boolean;
  onSignOut: () => void;
}) {
  const router = useRouter();
  const [signOutConfirm, setSignOutConfirm] = useState(false);
  return (
    <>
      {hasPassword ? (
        <>
          <SecondaryButton
            label="Change password"
            onPress={() => {
              router.push("/profile/change-password");
            }}
          />
          <SecondaryButton
            label="Two-factor authentication"
            onPress={() => {
              router.push("/profile/two-factor");
            }}
          />
        </>
      ) : hasPassword === false && canResetPassword ? (
        <HelperText>
          This account has no password. To add one, sign out and choose Forgot password.
        </HelperText>
      ) : null}
      {hasPasskeys && (
        <SecondaryButton
          label="Passkeys"
          onPress={() => {
            router.push("/profile/passkeys");
          }}
        />
      )}

      <ActionDialog
        title="Sign out?"
        message="You will need to sign in again to access your account."
        isPresented={signOutConfirm}
        onPresentedChange={setSignOutConfirm}
        actions={[{ label: "Sign Out", destructive: true, onPress: onSignOut }]}
      >
        <SecondaryButton
          label="Sign out"
          destructive
          onPress={() => {
            haptics.warning();
            setSignOutConfirm(true);
          }}
        />
      </ActionDialog>
    </>
  );
}

import { useState } from "react";
import { useRouter } from "expo-router";
import { Button, ConfirmationDialog, Text } from "@expo/ui/swift-ui";

import { SecondaryButton } from "@/components/ui/capsule-button";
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

      <ConfirmationDialog
        title="Sign out?"
        isPresented={signOutConfirm}
        onIsPresentedChange={setSignOutConfirm}
        titleVisibility="visible"
      >
        <ConfirmationDialog.Trigger>
          <SecondaryButton
            label="Sign out"
            destructive
            onPress={() => {
              haptics.warning();
              setSignOutConfirm(true);
            }}
          />
        </ConfirmationDialog.Trigger>
        <ConfirmationDialog.Actions>
          <Button label="Sign Out" role="destructive" onPress={onSignOut} />
          <Button label="Cancel" role="cancel" />
        </ConfirmationDialog.Actions>
        <ConfirmationDialog.Message>
          <Text>You will need to sign in again to access your account.</Text>
        </ConfirmationDialog.Message>
      </ConfirmationDialog>
    </>
  );
}

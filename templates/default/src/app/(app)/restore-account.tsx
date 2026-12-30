import { startTransition, useActionState, useState } from "react";
import { Column, Spacer } from "@expo/ui";
import { useMutation, useQuery } from "convex/react";

import BrandIcon from "@/components/ui/brand-icon";
import { ProminentButton, SecondaryButton } from "@/components/ui/capsule-button";
import { ErrorText } from "@/components/ui/status-text";
import { api } from "@/convex/_generated/api";
import { ACCOUNT_DELETION_GRACE_MS } from "@/convex/constants";
import { Page, Screen } from "@/components/ui/page";
import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";
import { signOut } from "@/lib/auth-client";
import { formatError } from "@/lib/convex-error";
import { haptics } from "@/lib/haptics";
import { fail, succeed, type FormState } from "@/lib/form-result";

const initialState: FormState = {};

export default function RestoreAccountScreen() {
  const colors = useColors();
  const me = useQuery(api.users.getMe);
  const restoreMutation = useMutation(api.users.restoreAccount);

  const [signingOut, setSigningOut] = useState(false);

  const [restoreState, restore, restorePending] = useActionState<FormState, void>(async () => {
    haptics.medium();
    try {
      await restoreMutation();
      succeed("Account restored");
      return {};
    } catch (err) {
      return fail(formatError(err));
    }
  }, initialState);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
  };

  if (!me?.deletedAt) {
    return (
      <Screen>
        <Spacer flexible />
      </Screen>
    );
  }

  const permanentDeleteAt = new Date(me.deletedAt + ACCOUNT_DELETION_GRACE_MS);
  const formattedDate = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(permanentDeleteAt);

  return (
    <Page centered alignment="center" top={48} spacing={24}>
      <BrandIcon size={72} />

      <Column spacing={12} alignment="center">
        <Text header size={24} weight="bold" color={colors.foreground} align="center">
          Account scheduled for deletion
        </Text>
        <Text size={15} color={colors.mutedForeground} align="center">
          {`Your account is set to be permanently deleted on ${formattedDate}. Restore now to keep your account and all of its data.`}
        </Text>
      </Column>

      <Column spacing={12} style={{ width: "100%" }}>
        <ProminentButton
          label={restorePending ? "Restoring..." : "Restore account"}
          onPress={() => startTransition(() => restore())}
          disabled={restorePending || signingOut}
        />
        <SecondaryButton
          label={signingOut ? "Signing out..." : "Sign out"}
          destructive
          disabled={restorePending || signingOut}
          onPress={handleSignOut}
        />
      </Column>

      {restoreState.error ? <ErrorText>{restoreState.error}</ErrorText> : null}
    </Page>
  );
}

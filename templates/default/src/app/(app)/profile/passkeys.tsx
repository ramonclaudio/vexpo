import { ObserveInteractiveMarker } from "expo-observe";
import { startTransition, useActionState, useState } from "react";
import { Column, Row } from "@expo/ui";
import { accessibilityElement } from "@expo/ui/swift-ui/modifiers";

import { PlainButton, ProminentButton } from "@/components/ui/capsule-button";
import { ConfirmAlert } from "@/components/ui/dialogs";
import { HelperText } from "@/components/ui/helper-text";
import { Page, PageTitle } from "@/components/ui/page";
import { ErrorText } from "@/components/ui/status-text";
import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";
import { useScenePrivacy } from "@/hooks/use-scene-privacy";
import { authClient } from "@/lib/auth-client";
import { UNEXPECTED_ERROR, fail, succeed, type FormState } from "@/lib/form-result";
import { haptics } from "@/lib/haptics";
import { accessibilityLabel, grow } from "@/lib/modifiers";
import { passkeyError } from "@/lib/passkeys";

async function changePasskeys(removeId: string | null): Promise<FormState> {
  try {
    const { error } = removeId
      ? await authClient.passkey.deletePasskey({ id: removeId })
      : await authClient.passkey.addPasskey();
    if (error) {
      const message = passkeyError(error);
      return message ? fail(message) : {};
    }
    succeed(removeId ? "Passkey removed" : "Passkey added");
    return {};
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

export default function PasskeysScreen() {
  const colors = useColors();
  const scenePrivacy = useScenePrivacy();
  const { data: passkeys, error: loadError, isPending: isLoading } = authClient.useListPasskeys();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [state, change, isPending] = useActionState<FormState, string | null>(
    (_, removeId) => changePasskeys(removeId),
    {},
  );
  const run = (removeId: string | null) => startTransition(() => change(removeId));
  const error =
    state.error ?? (loadError ? "Couldn't load your passkeys. Go back and try again." : undefined);

  return (
    <Page top={24} anchored={false} modifiers={scenePrivacy}>
      <PageTitle
        subtitle="Sign in with your face or fingerprint instead of a password."
        subtitleSize={14}
      >
        Passkeys
      </PageTitle>

      {error && <ErrorText>{error}</ErrorText>}

      {passkeys?.map((passkey) => {
        const name = passkey.name || "Passkey";
        return (
          <Row
            key={passkey.id}
            spacing={12}
            alignment="center"
            style={{
              width: "100%",
              paddingHorizontal: 20,
              paddingVertical: 14,
              backgroundColor: colors.muted,
              borderRadius: 20,
            }}
          >
            <Column spacing={2} modifiers={[grow, accessibilityElement("combine")]}>
              <Text size={16} weight="semibold">
                {name}
              </Text>
              <HelperText>{`Added ${new Date(passkey.createdAt).toLocaleDateString()}`}</HelperText>
            </Column>
            <ConfirmAlert
              title="Remove this passkey?"
              message="It will stop signing you in. You can also delete it in your password manager."
              confirmLabel="Remove"
              onConfirm={() => {
                setConfirmId(null);
                run(passkey.id);
              }}
              isPresented={confirmId === passkey.id}
              onPresentedChange={(shown) => setConfirmId(shown ? passkey.id : null)}
            >
              <PlainButton
                label="Remove"
                weight="medium"
                color={colors.destructive}
                disabled={isPending}
                modifiers={[accessibilityLabel(`Remove ${name}`)]}
                onPress={() => {
                  haptics.warning();
                  setConfirmId(passkey.id);
                }}
              />
            </ConfirmAlert>
          </Row>
        );
      })}
      {!isLoading && <ObserveInteractiveMarker />}
      {!isLoading && !error && !passkeys?.length && (
        <HelperText>{"You don't have any passkeys yet."}</HelperText>
      )}

      <ProminentButton
        label={isPending ? "Working..." : "Add a passkey"}
        onPress={() => run(null)}
        disabled={isPending}
      />
    </Page>
  );
}

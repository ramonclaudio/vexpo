import { startTransition, useActionState, useState } from "react";
import { Alert, Button, HStack, Host, ScrollView, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  accessibilityElement,
  accessibilityLabel,
  background,
  buttonStyle,
  contentShape,
  disabled,
  foregroundStyle,
  frame,
  padding,
  shapes,
} from "@expo/ui/swift-ui/modifiers";

import { ProminentButton } from "@/components/ui/capsule-button";
import { HelperText } from "@/components/ui/helper-text";
import { ErrorText } from "@/components/ui/status-text";
import { TouchTarget } from "@/constants/layout";
import { Colors } from "@/constants/theme";
import { useScenePrivacy } from "@/hooks/use-scene-privacy";
import { authClient } from "@/lib/auth-client";
import { useDynamicFont } from "@/lib/dynamic-font";
import { UNEXPECTED_ERROR, fail, succeed } from "@/lib/form-result";
import { haptics } from "@/lib/haptics";
import { passkeyError } from "@/lib/passkeys";

type FormState = { error?: string };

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
  const dfont = useDynamicFont();
  const scenePrivacy = useScenePrivacy();
  const { data: passkeys, error: loadError, isPending: isLoading } = authClient.useListPasskeys();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [state, change, isPending] = useActionState<FormState, string | null>(
    (_, removeId) => changePasskeys(removeId),
    {},
  );
  const run = (removeId: string | null) => startTransition(() => change(removeId));
  const error = state.error ?? (loadError ? "Couldn't load your passkeys. Go back and try again." : undefined);

  return (
    <Host
      alignment="center"
      seedColor={Colors.primary}
      style={{ flex: 1, backgroundColor: Colors.background }}
      modifiers={scenePrivacy}
    >
      <ScrollView>
        <VStack
          spacing={20}
          alignment="leading"
          modifiers={[padding({ horizontal: 24, top: 24, bottom: 40 })]}
        >
          <VStack spacing={6} alignment="leading">
            <Text
              modifiers={[
                dfont({ size: 28, weight: "bold" }),
                accessibilityAddTraits(["isHeader"]),
              ]}
            >
              Passkeys
            </Text>
            <Text modifiers={[dfont({ size: 14 }), foregroundStyle(Colors.mutedForeground)]}>
              Sign in with Face ID or Touch ID instead of a password.
            </Text>
          </VStack>

          {error && <ErrorText>{error}</ErrorText>}

          {passkeys?.map((passkey) => {
            const name = passkey.name || "Passkey";
            return (
              <HStack
                key={passkey.id}
                spacing={12}
                alignment="center"
                modifiers={[
                  frame({ maxWidth: Infinity }),
                  padding({ horizontal: 20, vertical: 14 }),
                  background(
                    Colors.muted,
                    shapes.roundedRectangle({ cornerRadius: 20, roundedCornerStyle: "continuous" }),
                  ),
                ]}
              >
                <VStack
                  alignment="leading"
                  spacing={2}
                  modifiers={[accessibilityElement("combine")]}
                >
                  <Text modifiers={[dfont({ size: 16, weight: "semibold" })]}>{name}</Text>
                  <Text modifiers={[dfont({ size: 13 }), foregroundStyle(Colors.mutedForeground)]}>
                    {`Added ${new Date(passkey.createdAt).toLocaleDateString()}`}
                  </Text>
                </VStack>
                <Spacer />
                <Alert
                  title="Remove this passkey?"
                  isPresented={confirmId === passkey.id}
                  onIsPresentedChange={(shown) => setConfirmId(shown ? passkey.id : null)}
                >
                  <Alert.Trigger>
                    <Button
                      modifiers={[
                        buttonStyle("plain"),
                        frame({ minHeight: TouchTarget.min }),
                        contentShape(shapes.rectangle()),
                        disabled(isPending),
                        accessibilityLabel(`Remove ${name}`),
                      ]}
                      onPress={() => {
                        haptics.warning();
                        setConfirmId(passkey.id);
                      }}
                    >
                      <Text
                        modifiers={[
                          dfont({ size: 14, weight: "medium" }),
                          foregroundStyle(Colors.destructive),
                        ]}
                      >
                        Remove
                      </Text>
                    </Button>
                  </Alert.Trigger>
                  <Alert.Actions>
                    <Button
                      label="Remove"
                      role="destructive"
                      onPress={() => {
                        setConfirmId(null);
                        run(passkey.id);
                      }}
                    />
                    <Button label="Cancel" role="cancel" />
                  </Alert.Actions>
                  <Alert.Message>
                    <Text>It will stop signing you in. You can also delete it in the Passwords app.</Text>
                  </Alert.Message>
                </Alert>
              </HStack>
            );
          })}
          {!isLoading && !error && !passkeys?.length && (
            <HelperText>{"You don't have any passkeys yet."}</HelperText>
          )}

          <ProminentButton
            label={isPending ? "Working..." : "Add a passkey"}
            onPress={() => run(null)}
            disabled={isPending}
          />
        </VStack>
      </ScrollView>
    </Host>
  );
}

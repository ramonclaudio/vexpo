import { Button, ConfirmationDialog, Spacer, Text } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";

export function DiscardChangesDialog({
  message,
  pendingNavAction,
  onDiscard,
  onDismiss,
}: {
  message: string;
  pendingNavAction: unknown;
  onDiscard: () => void;
  onDismiss: () => void;
}) {
  return (
    <ConfirmationDialog
      title="Discard changes?"
      isPresented={pendingNavAction !== null}
      onIsPresentedChange={(v) => {
        if (!v) onDismiss();
      }}
      titleVisibility="visible"
    >
      <ConfirmationDialog.Trigger>
        <Spacer modifiers={[frame({ width: 0, height: 0 })]} />
      </ConfirmationDialog.Trigger>
      <ConfirmationDialog.Actions>
        <Button label="Discard" role="destructive" onPress={onDiscard} />
        <Button label="Keep Editing" role="cancel" />
      </ConfirmationDialog.Actions>
      <ConfirmationDialog.Message>
        <Text>{message}</Text>
      </ConfirmationDialog.Message>
    </ConfirmationDialog>
  );
}

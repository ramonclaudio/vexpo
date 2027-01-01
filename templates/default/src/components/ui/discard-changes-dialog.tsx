import { ActionDialog } from "@/components/ui/dialogs";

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
    <ActionDialog
      title="Discard changes?"
      message={message}
      isPresented={pendingNavAction !== null}
      onPresentedChange={(shown) => {
        if (!shown) onDismiss();
      }}
      actions={[{ label: "Discard", destructive: true, onPress: onDiscard }]}
      cancelLabel="Keep Editing"
    />
  );
}

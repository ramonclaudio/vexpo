import { type ReactNode } from "react";
import { Spacer } from "@expo/ui";
import { Alert, Button, ConfirmationDialog, Text } from "@expo/ui/swift-ui";

type DialogProps = {
  title: string;
  isPresented: boolean;
  onPresentedChange: (isPresented: boolean) => void;
};

export type ConfirmAlertProps = DialogProps & {
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  children: ReactNode;
};

export type ActionDialogProps = DialogProps & {
  message?: string;
  actions: { label: string; destructive?: boolean; onPress: () => void }[];
  cancelLabel?: string;
  children?: ReactNode;
};

export function ConfirmAlert({
  title,
  message,
  confirmLabel,
  onConfirm,
  isPresented,
  onPresentedChange,
  children,
}: ConfirmAlertProps) {
  return (
    <Alert title={title} isPresented={isPresented} onIsPresentedChange={onPresentedChange}>
      <Alert.Trigger>{children}</Alert.Trigger>
      <Alert.Actions>
        <Button label={confirmLabel} role="destructive" onPress={onConfirm} />
        <Button label="Cancel" role="cancel" />
      </Alert.Actions>
      <Alert.Message>
        <Text>{message}</Text>
      </Alert.Message>
    </Alert>
  );
}

export function ActionDialog({
  title,
  message,
  actions,
  cancelLabel = "Cancel",
  isPresented,
  onPresentedChange,
  children = <Spacer size={0} />,
}: ActionDialogProps) {
  return (
    <ConfirmationDialog
      title={title}
      isPresented={isPresented}
      onIsPresentedChange={onPresentedChange}
      titleVisibility="visible"
    >
      <ConfirmationDialog.Trigger>{children}</ConfirmationDialog.Trigger>
      <ConfirmationDialog.Actions>
        {actions.map(({ label, destructive, onPress }) => (
          <Button
            key={label}
            label={label}
            role={destructive ? "destructive" : undefined}
            onPress={onPress}
          />
        ))}
        <Button label={cancelLabel} role="cancel" />
      </ConfirmationDialog.Actions>
      {message ? (
        <ConfirmationDialog.Message>
          <Text>{message}</Text>
        </ConfirmationDialog.Message>
      ) : null}
    </ConfirmationDialog>
  );
}

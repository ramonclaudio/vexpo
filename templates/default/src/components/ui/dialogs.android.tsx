import { type ReactNode } from "react";
import { BottomSheet, Column } from "@expo/ui";
import { AlertDialog, Box, TextButton } from "@expo/ui/jetpack-compose";

import type { ActionDialogProps, ConfirmAlertProps } from "@/components/ui/dialogs";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { ButtonTokens } from "@/constants/layout";
import { useColors } from "@/hooks/use-theme";
import { grow } from "@/lib/modifiers";

function Dialog({
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive,
  onConfirm,
  onDismiss,
}: {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  const colors = useColors();
  return (
    <AlertDialog onDismissRequest={onDismiss} colors={{ containerColor: colors.card }}>
      <AlertDialog.Title>
        <Text size={20} weight="bold" color={colors.foreground}>
          {title}
        </Text>
      </AlertDialog.Title>
      {message ? (
        <AlertDialog.Text>
          <Text size={15} color={colors.mutedForeground}>
            {message}
          </Text>
        </AlertDialog.Text>
      ) : null}
      <AlertDialog.ConfirmButton>
        <TextButton onClick={onConfirm}>
          <Text
            size={15}
            weight="semibold"
            color={destructive ? colors.destructive : colors.foreground}
          >
            {confirmLabel}
          </Text>
        </TextButton>
      </AlertDialog.ConfirmButton>
      <AlertDialog.DismissButton>
        <TextButton onClick={onDismiss}>
          <Text size={15} weight="medium" color={colors.foreground}>
            {cancelLabel}
          </Text>
        </TextButton>
      </AlertDialog.DismissButton>
    </AlertDialog>
  );
}

const WithTrigger = ({ trigger, children }: { trigger: ReactNode; children: ReactNode }) => (
  <Box>
    {trigger}
    {children}
  </Box>
);

export function ConfirmAlert({
  title,
  message,
  confirmLabel,
  onConfirm,
  isPresented,
  onPresentedChange,
  children,
}: ConfirmAlertProps) {
  const dismiss = () => onPresentedChange(false);
  return (
    <WithTrigger trigger={children}>
      {isPresented ? (
        <Dialog
          title={title}
          message={message}
          confirmLabel={confirmLabel}
          cancelLabel="Cancel"
          destructive
          onConfirm={() => {
            dismiss();
            onConfirm();
          }}
          onDismiss={dismiss}
        />
      ) : null}
    </WithTrigger>
  );
}

export function ActionDialog({
  title,
  message,
  actions,
  cancelLabel = "Cancel",
  isPresented,
  onPresentedChange,
  children,
}: ActionDialogProps) {
  const colors = useColors();
  const dismiss = () => onPresentedChange(false);
  const [only] = actions;
  return (
    <WithTrigger trigger={children}>
      {isPresented && only && actions.length === 1 ? (
        <Dialog
          title={title}
          message={message}
          confirmLabel={only.label}
          cancelLabel={cancelLabel}
          destructive={only.destructive === true}
          onConfirm={() => {
            dismiss();
            only.onPress();
          }}
          onDismiss={dismiss}
        />
      ) : null}
      {actions.length > 1 ? (
        <BottomSheet
          isPresented={isPresented}
          onDismiss={dismiss}
          containerColor={colors.card}
          contentPadding={{ left: 24, right: 24, bottom: 24 }}
        >
          <Column spacing={4} style={{ width: "100%" }}>
            <Text size={17} weight="semibold" color={colors.foreground}>
              {title}
            </Text>
            {actions.map(({ label, destructive, onPress }) => (
              <Pressable
                key={label}
                minHeight={ButtonTokens.height}
                style={{ width: "100%" }}
                onPress={() => {
                  dismiss();
                  onPress();
                }}
              >
                <Text
                  size={16}
                  color={destructive ? colors.destructive : colors.foreground}
                  modifiers={[grow]}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </Column>
        </BottomSheet>
      ) : null}
    </WithTrigger>
  );
}

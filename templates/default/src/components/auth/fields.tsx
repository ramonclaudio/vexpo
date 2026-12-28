import { useEffect, useRef, type ComponentProps, type Ref } from "react";
import { useNativeState } from "@expo/ui/swift-ui";
import {
  accessibilityHint,
  accessibilityLabel,
  autocorrectionDisabled,
  disabled as disabledModifier,
  foregroundStyle,
  keyboardType,
  submitLabel,
  textContentType,
  textInputAutocapitalization,
} from "@expo/ui/swift-ui/modifiers";
import { scheduleOnRN } from "react-native-worklets";

import { PasswordField, type PasswordFieldRef } from "@/components/auth/password-field";
import { CapsuleTextField, type TextFieldState } from "@/components/ui/capsule-text-field";
import { HelperText } from "@/components/ui/helper-text";
import { LabeledField } from "@/components/ui/labeled-field";
import { Colors } from "@/constants/theme";
import { PASSWORD_MIN_LENGTH } from "@/convex/constants";
import { maskUsername } from "@/lib/masks";

type FieldProps = ComponentProps<typeof CapsuleTextField>;

export function EmailField({
  hint = "Enter the email address for your account",
  contentType = "username",
  submit = "next",
  disabled,
  modifiers,
  ...props
}: FieldProps & {
  hint?: string;
  contentType?: "username" | "emailAddress";
  submit?: Parameters<typeof submitLabel>[0];
  disabled: boolean;
}) {
  return (
    <CapsuleTextField
      placeholder="you@example.com"
      {...props}
      modifiers={[
        keyboardType("email-address"),
        autocorrectionDisabled(),
        textInputAutocapitalization("never"),
        textContentType(contentType),
        ...(modifiers ?? []),
        disabledModifier(disabled),
        submitLabel(submit),
        accessibilityLabel("Email address"),
        accessibilityHint(hint),
      ]}
    />
  );
}

export function UsernameField({
  text,
  onChange,
  hint,
  disabled,
  ...props
}: Pick<FieldProps, "ref" | "onSubmit"> & {
  text: TextFieldState;
  onChange: (username: string) => void;
  hint: string;
  disabled: boolean;
}) {
  return (
    <CapsuleTextField
      {...props}
      text={text}
      placeholder="johndoe"
      onTextChange={(raw) => {
        "worklet";
        const next = maskUsername(raw);
        text.set(next);
        scheduleOnRN(onChange, next);
      }}
      modifiers={[
        keyboardType("ascii-capable"),
        autocorrectionDisabled(),
        textInputAutocapitalization("never"),
        textContentType("username"),
        disabledModifier(disabled),
        submitLabel("next"),
        accessibilityLabel("Username"),
        accessibilityHint(hint),
      ]}
    />
  );
}

export function AccountField({ email }: { email: string }) {
  const text = useNativeState(email);
  useEffect(() => {
    text.set(email);
  }, [email, text]);
  return (
    <LabeledField label="Account">
      <CapsuleTextField
        text={text}
        modifiers={[
          foregroundStyle(Colors.mutedForeground),
          textContentType("username"),
          disabledModifier(true),
          accessibilityLabel("Account email"),
        ]}
      />
    </LabeledField>
  );
}

export function NewPasswordFields({
  ref,
  confirmLabel,
  onChange,
  onConfirmChange,
  onSubmit,
  disabled,
}: {
  ref: Ref<PasswordFieldRef>;
  confirmLabel: string;
  onChange: (password: string) => void;
  onConfirmChange: (password: string) => void;
  onSubmit: () => void;
  disabled: boolean;
}) {
  const confirmRef = useRef<PasswordFieldRef>(null);
  return (
    <>
      <LabeledField label="New password">
        <PasswordField
          ref={ref}
          onTextChange={onChange}
          onSubmit={() => confirmRef.current?.focus()}
          contentType="newPassword"
          disabled={disabled}
          submitLabelType="next"
          accessibilityLabel="New password"
          accessibilityHint={`Choose a new password with at least ${PASSWORD_MIN_LENGTH} characters`}
        />
        <HelperText>{`At least ${PASSWORD_MIN_LENGTH} characters.`}</HelperText>
      </LabeledField>
      <LabeledField label={confirmLabel}>
        <PasswordField
          ref={confirmRef}
          onTextChange={onConfirmChange}
          onSubmit={onSubmit}
          contentType="newPassword"
          disabled={disabled}
          accessibilityLabel="Confirm new password"
          accessibilityHint="Re-enter the new password to confirm"
        />
      </LabeledField>
    </>
  );
}

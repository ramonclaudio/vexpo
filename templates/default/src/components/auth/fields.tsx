import { useEffect, useRef, type ComponentProps, type Ref } from "react";
import { useNativeState } from "@expo/ui";
import { scheduleOnRN } from "react-native-worklets";

import {
  PasswordField,
  withoutStrongPassword,
  type TextInputRef,
} from "@/components/auth/password-field";
import { CapsuleTextField, type TextFieldState } from "@/components/ui/capsule-text-field";
import { HelperText } from "@/components/ui/helper-text";
import { LabeledField } from "@/components/ui/labeled-field";
import { useColors } from "@/hooks/use-theme";
import { PASSWORD_MIN_LENGTH } from "@/convex/constants";
import { maskUsername } from "@/lib/masks";

type FieldProps = ComponentProps<typeof CapsuleTextField>;

export function EmailField({
  hint = "Enter the email address for your account",
  disabled,
  ...props
}: FieldProps & { disabled: boolean }) {
  return (
    <CapsuleTextField
      placeholder="you@example.com"
      keyboardType="email-address"
      autoCorrect={false}
      autoCapitalize="none"
      autoComplete="username"
      returnKeyType="next"
      editable={!disabled}
      accessibilityLabel="Email address"
      hint={hint}
      {...props}
    />
  );
}

export function UsernameField({
  value,
  onChange,
  disabled,
  ...props
}: Pick<FieldProps, "ref" | "hint" | "onSubmitEditing"> & {
  value: TextFieldState;
  onChange: (username: string) => void;
  disabled: boolean;
}) {
  return (
    <CapsuleTextField
      {...props}
      value={value}
      placeholder="johndoe"
      onChangeText={(raw) => {
        "worklet";
        const next = maskUsername(raw);
        value.set(next);
        scheduleOnRN(onChange, next);
      }}
      keyboardType="ascii-capable"
      autoCorrect={false}
      autoCapitalize="none"
      autoComplete="username"
      returnKeyType="next"
      editable={!disabled}
      accessibilityLabel="Username"
    />
  );
}

export function AccountField({ email }: { email: string }) {
  const colors = useColors();
  const text = useNativeState(email);
  useEffect(() => {
    text.set(email);
  }, [email, text]);
  return (
    <LabeledField label="Account">
      <CapsuleTextField
        value={text}
        autoComplete="username"
        editable={false}
        accessibilityLabel="Account email"
        color={colors.mutedForeground}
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
  ref: Ref<TextInputRef>;
  confirmLabel: string;
  onChange: (password: string) => void;
  onConfirmChange: (password: string) => void;
  onSubmit: () => void;
  disabled: boolean;
}) {
  const confirmRef = useRef<TextInputRef>(null);
  return (
    <>
      <LabeledField label="New password">
        <PasswordField
          ref={ref}
          onChangeText={onChange}
          onSubmitEditing={() => confirmRef.current?.focus()}
          autoComplete={withoutStrongPassword("new-password")}
          disabled={disabled}
          returnKeyType="next"
          accessibilityLabel="New password"
          hint={`Choose a new password with at least ${PASSWORD_MIN_LENGTH} characters`}
        />
        <HelperText>{`At least ${PASSWORD_MIN_LENGTH} characters.`}</HelperText>
      </LabeledField>
      <LabeledField label={confirmLabel}>
        <PasswordField
          ref={confirmRef}
          onChangeText={onConfirmChange}
          onSubmitEditing={onSubmit}
          autoComplete={withoutStrongPassword("new-password")}
          disabled={disabled}
          accessibilityLabel="Confirm new password"
          hint="Re-enter the new password to confirm"
        />
      </LabeledField>
    </>
  );
}

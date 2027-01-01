import { useState } from "react";
import type { TextInputRef } from "@expo/ui";
import { accessibilityElement, privacySensitive } from "@expo/ui/swift-ui/modifiers";

import { CapsuleTextField, type TextFieldState } from "@/components/ui/capsule-text-field";
import { HelperText } from "@/components/ui/helper-text";
import { ProminentButton } from "@/components/ui/capsule-button";
import { LabeledField } from "@/components/ui/labeled-field";
import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";
import { BIO_MAX_LENGTH } from "@/convex/constants";
import { EmailField, UsernameField } from "@/components/auth/fields";
import { lines } from "@/lib/modifiers";

export function ProfileFields({
  nameState,
  usernameState,
  emailState,
  bioState,
  onNameChange,
  onUsernameChange,
  onEmailChange,
  onBioChange,
  isSaving,
  emailFeatures,
  isGuest,
  createdAt,
  hasChanges,
  onSave,
}: {
  nameState: TextFieldState;
  usernameState: TextFieldState;
  emailState: TextFieldState;
  bioState: TextFieldState;
  onNameChange: (v: string) => void;
  onUsernameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onBioChange: (v: string) => void;
  isSaving: boolean;
  emailFeatures: boolean;
  isGuest: boolean;
  createdAt: number;
  hasChanges: boolean;
  onSave: () => void;
}) {
  const colors = useColors();
  const [usernameField, setUsernameField] = useState<TextInputRef | null>(null);
  const [emailField, setEmailField] = useState<TextInputRef | null>(null);
  const [bioField, setBioField] = useState<TextInputRef | null>(null);
  const focusBio = () => bioField?.focus();

  return (
    <>
      <LabeledField label="Name">
        <CapsuleTextField
          value={nameState}
          placeholder="Name"
          onChangeText={onNameChange}
          autoCapitalize="words"
          autoComplete="name"
          editable={!isSaving}
          returnKeyType="next"
          onSubmitEditing={isGuest ? focusBio : () => usernameField?.focus()}
          accessibilityLabel="Name"
          hint="Edit the display name for your account"
        />
      </LabeledField>

      {isGuest ? null : (
        <>
          <LabeledField label="Username">
            <UsernameField
              ref={setUsernameField}
              value={usernameState}
              onChange={onUsernameChange}
              onSubmitEditing={emailFeatures ? () => emailField?.focus() : focusBio}
              hint="Edit the username for your account"
              disabled={isSaving}
            />
            <HelperText>Name and username are shown on your profile.</HelperText>
          </LabeledField>

          <LabeledField label="Email">
            <EmailField
              ref={setEmailField}
              value={emailState}
              onChangeText={onEmailChange}
              onSubmitEditing={focusBio}
              autoComplete="email"
              hint={
                emailFeatures
                  ? "Edit the email address for your account"
                  : "Email change is disabled until email verification is configured"
              }
              disabled={isSaving || !emailFeatures}
              modifiers={[privacySensitive()]}
            />
            {emailFeatures ? (
              <HelperText>
                Changing your email requires verifying the new address with a 6‑digit code.
              </HelperText>
            ) : __DEV__ ? (
              <HelperText>
                Email change requires Resend. See the Resend setup in the README.
              </HelperText>
            ) : null}
          </LabeledField>
        </>
      )}

      <LabeledField label="Bio">
        <CapsuleTextField
          ref={setBioField}
          value={bioState}
          placeholder="A few words about yourself"
          onChangeText={onBioChange}
          maxLength={BIO_MAX_LENGTH}
          multiline
          editable={!isSaving}
          returnKeyType="done"
          accessibilityLabel="Bio"
          hint={`Up to ${BIO_MAX_LENGTH} characters describing yourself`}
          modifiers={[lines(1, 4)]}
        />
        <HelperText>
          {isGuest
            ? `Up to ${BIO_MAX_LENGTH} characters. It comes with you when you create an account.`
            : `Up to ${BIO_MAX_LENGTH} characters. Shown on your profile.`}
        </HelperText>
      </LabeledField>

      <LabeledField
        label={isGuest ? "Browsing since" : "Member since"}
        modifiers={[accessibilityElement("combine")]}
      >
        <Text size={16} color={colors.mutedForeground}>
          {formatDate(createdAt)}
        </Text>
      </LabeledField>

      {hasChanges ? (
        <ProminentButton
          label={isSaving ? "Saving..." : "Save changes"}
          onPress={onSave}
          disabled={isSaving}
        />
      ) : null}
    </>
  );
}

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

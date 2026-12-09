import { useState } from "react";
import { Text, TextField, type TextFieldRef } from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  accessibilityHint,
  accessibilityLabel,
  autocorrectionDisabled,
  background,
  disabled,
  foregroundStyle,
  frame,
  keyboardType,
  lineLimit,
  onSubmit,
  padding,
  privacySensitive,
  shapes,
  submitLabel,
  textContentType,
  textFieldStyle,
  textInputAutocapitalization,
} from "@expo/ui/swift-ui/modifiers";
import { scheduleOnRN } from "react-native-worklets";

import { CapsuleTextField, type TextFieldState } from "@/components/ui/capsule-text-field";
import { HelperText } from "@/components/ui/helper-text";
import { ProminentButton } from "@/components/ui/capsule-button";
import { LabeledField } from "@/components/ui/labeled-field";
import { Colors } from "@/constants/theme";
import { BIO_MAX_LENGTH } from "@/convex/constants";
import { maskUsername } from "@/lib/masks";
import { useDynamicFont } from "@/lib/dynamic-font";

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
  const dfont = useDynamicFont();
  const [usernameField, setUsernameField] = useState<TextFieldRef | null>(null);
  const [emailField, setEmailField] = useState<TextFieldRef | null>(null);
  const [bioField, setBioField] = useState<TextFieldRef | null>(null);
  const focusBio = () => void bioField?.focus();

  return (
    <>
      <LabeledField label="Name">
        <CapsuleTextField
          text={nameState}
          placeholder="Name"
          onTextChange={onNameChange}
          modifiers={[
            textInputAutocapitalization("words"),
            textContentType("name"),
            disabled(isSaving),
            submitLabel("next"),
            onSubmit(isGuest ? focusBio : () => void usernameField?.focus()),
            accessibilityLabel("Name"),
            accessibilityHint("Edit the display name for your account"),
          ]}
        />
      </LabeledField>

      {isGuest ? null : (
        <>
          <LabeledField label="Username">
            <CapsuleTextField
              ref={setUsernameField}
              text={usernameState}
              placeholder="johndoe"
              onTextChange={(text) => {
                "worklet";
                const next = maskUsername(text);
                usernameState.set(next);
                scheduleOnRN(onUsernameChange, next);
              }}
              modifiers={[
                keyboardType("ascii-capable"),
                autocorrectionDisabled(),
                textInputAutocapitalization("never"),
                textContentType("username"),
                disabled(isSaving),
                submitLabel("next"),
                onSubmit(emailFeatures ? () => void emailField?.focus() : focusBio),
                accessibilityLabel("Username"),
                accessibilityHint("Edit the username for your account"),
              ]}
            />
            <HelperText>Name and username are shown on your profile.</HelperText>
          </LabeledField>

          <LabeledField label="Email">
            <CapsuleTextField
              ref={setEmailField}
              text={emailState}
              placeholder="you@example.com"
              onTextChange={onEmailChange}
              modifiers={[
                keyboardType("email-address"),
                autocorrectionDisabled(),
                textInputAutocapitalization("never"),
                textContentType("emailAddress"),
                privacySensitive(),
                disabled(isSaving || !emailFeatures),
                submitLabel("next"),
                onSubmit(focusBio),
                accessibilityLabel("Email address"),
                accessibilityHint(
                  emailFeatures
                    ? "Edit the email address for your account"
                    : "Email change is disabled until email verification is configured",
                ),
              ]}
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
        <TextField
          ref={setBioField}
          text={bioState}
          placeholder="A few words about yourself"
          onTextChange={onBioChange}
          maxLength={BIO_MAX_LENGTH}
          axis="vertical"
          modifiers={[
            textFieldStyle("plain"),
            padding({ horizontal: 16, vertical: 12 }),
            frame({ maxWidth: Infinity }),
            background(
              Colors.muted,
              shapes.roundedRectangle({ cornerRadius: 20, roundedCornerStyle: "continuous" }),
            ),
            dfont({ size: 16 }),
            lineLimit({ min: 1, max: 4 }),
            disabled(isSaving),
            submitLabel("done"),
            accessibilityLabel("Bio"),
            accessibilityHint(`Up to ${BIO_MAX_LENGTH} characters describing yourself`),
          ]}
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
        <Text modifiers={[dfont({ size: 16 }), foregroundStyle(Colors.mutedForeground)]}>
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

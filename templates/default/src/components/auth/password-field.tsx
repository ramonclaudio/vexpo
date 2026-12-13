import { useImperativeHandle, useRef, useState, type Ref } from "react";
import {
  Button,
  HStack,
  Image,
  SecureField,
  TextField,
  useNativeState,
  type SecureFieldRef,
  type TextFieldRef,
} from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  accessibilityHint,
  accessibilityInputLabels,
  accessibilityLabel,
  animation,
  Animation,
  autocorrectionDisabled,
  background,
  buttonStyle,
  contentShape,
  contentTransition,
  disabled as disabledMod,
  dynamicTypeSize,
  frame,
  onSubmit as onSubmitMod,
  padding,
  shapes,
  submitLabel,
  textContentType,
  textFieldStyle,
  textInputAutocapitalization,
} from "@expo/ui/swift-ui/modifiers";

import { ButtonTokens } from "@/constants/layout";
import { Duration, DynamicType, toSeconds } from "@/constants/ui";
import { Colors } from "@/constants/theme";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useDynamicFont } from "@/lib/dynamic-font";
import { haptics } from "@/lib/haptics";
import { PASSWORD_MAX_LENGTH } from "@/convex/constants";

type SubmitLabel = Parameters<typeof submitLabel>[0];
type ContentType = "password" | "newPassword";

export type PasswordFieldRef = { focus: () => void };

type Props = {
  ref?: Ref<PasswordFieldRef>;
  onTextChange: (next: string) => void;
  onSubmit?: () => void;
  submitLabelType?: SubmitLabel;
  contentType?: ContentType;
  disabled?: boolean;
  accessibilityLabel: string;
  accessibilityHint?: string;
};

export function PasswordField({
  ref,
  onTextChange,
  onSubmit,
  submitLabelType = "done",
  contentType = "password",
  disabled = false,
  accessibilityLabel: a11yLabel,
  accessibilityHint: a11yHint = "Enter your password",
}: Props) {
  const dfont = useDynamicFont();
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [refocus, setRefocus] = useState(false);
  const state = useNativeState("");
  const focused = useRef(false);
  const textRef = useRef<TextFieldRef>(null);
  const secureRef = useRef<SecureFieldRef>(null);

  useImperativeHandle(ref, () => ({
    focus: () => {
      if (visible) textRef.current?.focus();
      else secureRef.current?.focus();
    },
  }));

  const fieldModifiers = [
    textFieldStyle("plain"),
    frame({ maxWidth: Infinity }),
    dfont({ size: 16 }),
    autocorrectionDisabled(),
    textInputAutocapitalization("never"),
    textContentType(contentType),
    disabledMod(disabled),
    submitLabel(submitLabelType),
    accessibilityLabel(a11yLabel),
    accessibilityHint(a11yHint),
    ...(onSubmit ? [onSubmitMod(onSubmit)] : []),
  ];

  return (
    <HStack
      spacing={8}
      modifiers={[
        padding({ horizontal: 16 }),
        frame({ maxWidth: Infinity, minHeight: ButtonTokens.height }),
        background(Colors.muted, shapes.capsule()),
      ]}
    >
      {visible ? (
        <TextField
          ref={textRef}
          autoFocus={refocus}
          text={state}
          maxLength={PASSWORD_MAX_LENGTH}
          placeholder={a11yLabel}
          onTextChange={onTextChange}
          onFocusChange={(f) => {
            focused.current = f;
          }}
          modifiers={fieldModifiers}
        />
      ) : (
        <SecureField
          ref={secureRef}
          autoFocus={refocus}
          text={state}
          maxLength={PASSWORD_MAX_LENGTH}
          placeholder="••••••••"
          onTextChange={onTextChange}
          onFocusChange={(f) => {
            focused.current = f;
          }}
          modifiers={fieldModifiers}
        />
      )}
      <Button
        modifiers={[
          buttonStyle("plain"),
          frame({ width: 44, height: 44 }),
          contentShape(shapes.rectangle()),
          disabledMod(disabled),
          accessibilityLabel(visible ? "Hide password" : "Show password"),
          accessibilityHint(visible ? "Tap to mask the password" : "Tap to reveal the password"),
          accessibilityInputLabels(["show password", "hide password"]),
        ]}
        onPress={() => {
          haptics.selection();
          setRefocus(focused.current);
          setVisible((v) => !v);
        }}
      >
        <Image
          systemName={visible ? "eye.slash" : "eye"}
          color={Colors.mutedForeground}
          modifiers={[
            dfont({ size: 18 }),
            dynamicTypeSize({ max: DynamicType.control }),
            ...(reduceMotion
              ? []
              : [
                  contentTransition("symbolEffect", { symbolEffect: { effect: "replace" } }),
                  animation(Animation.smooth({ duration: toSeconds(Duration.normal) }), visible),
                ]),
            accessibilityHidden(true),
          ]}
        />
      </Button>
    </HStack>
  );
}

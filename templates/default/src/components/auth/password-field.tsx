import { useRef, useState } from "react";
import { Row, TextInput, useNativeState } from "@expo/ui";
import {
  accessibilityHint,
  animation,
  Animation,
  contentTransition,
} from "@expo/ui/swift-ui/modifiers";

import type { TextInputProps } from "@/components/ui/capsule-text-field";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { ButtonTokens, TouchTarget } from "@/constants/layout";
import { Duration, toSeconds } from "@/constants/ui";
import { useColors } from "@/hooks/use-theme";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { dynamicFont, fontFamily } from "@/lib/dynamic-font";
import { haptics } from "@/lib/haptics";
import { grow } from "@/lib/modifiers";
import { PASSWORD_MAX_LENGTH } from "@/convex/constants";

export type { TextInputRef } from "@expo/ui";

export const withoutStrongPassword = (autoComplete: TextInputProps["autoComplete"]) =>
  process.env.EXPO_OS === "ios" ? "one-time-code" : autoComplete;

export function PasswordField({
  hint = "Enter your password",
  disabled = false,
  accessibilityLabel: label,
  ...props
}: TextInputProps & { hint?: string; disabled?: boolean; accessibilityLabel: string }) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [refocus, setRefocus] = useState(false);
  const value = useNativeState("");
  const focused = useRef(false);

  return (
    <Row
      spacing={8}
      alignment="center"
      style={{
        width: "100%",
        paddingHorizontal: 16,
        paddingVertical: (ButtonTokens.height - TouchTarget.min) / 2,
        backgroundColor: colors.muted,
        borderRadius: ButtonTokens.height / 2,
      }}
    >
      <TextInput
        autoComplete="current-password"
        returnKeyType="done"
        {...props}
        value={value}
        secureTextEntry={!visible}
        keyboardType="visible-password"
        autoFocus={refocus}
        onFocus={() => {
          focused.current = true;
        }}
        onBlur={() => {
          focused.current = false;
        }}
        maxLength={PASSWORD_MAX_LENGTH}
        placeholder={visible ? label : "••••••••"}
        autoCorrect={false}
        autoCapitalize="none"
        editable={!disabled}
        accessibilityLabel={label}
        placeholderTextColor={
          process.env.EXPO_OS === "android" ? colors.mutedForeground : undefined
        }
        textStyle={{ fontSize: 16, fontFamily: fontFamily({}), color: colors.foreground }}
        modifiers={[grow, dynamicFont({ size: 16 }), accessibilityHint(hint)]}
      />
      <Pressable
        disabled={disabled}
        minWidth={TouchTarget.min}
        minHeight={TouchTarget.min}
        label={visible ? "Hide password" : "Show password"}
        hint={visible ? "Tap to mask the password" : "Tap to reveal the password"}
        inputLabels={["show password", "hide password"]}
        onPress={() => {
          haptics.selection();
          setRefocus(focused.current);
          setVisible((v) => !v);
        }}
      >
        <Icon
          name={visible ? "eye.slash" : "eye"}
          size={18}
          color={colors.mutedForeground}
          modifiers={
            reduceMotion
              ? []
              : [
                  contentTransition("symbolEffect", { symbolEffect: { effect: "replace" } }),
                  animation(Animation.smooth({ duration: toSeconds(Duration.normal) }), visible),
                ]
          }
        />
      </Pressable>
    </Row>
  );
}

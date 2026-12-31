import { Column } from "@expo/ui";
import {
  dynamicTypeSize,
  kerning,
  monospacedDigit,
  strokeBorder,
} from "@expo/ui/swift-ui/modifiers";
import { useWindowDimensions } from "react-native";
import { scheduleOnRN } from "react-native-worklets";

import {
  CapsuleTextField,
  type TextFieldState,
  type TextInputProps,
} from "@/components/ui/capsule-text-field";
import { DynamicType, otpKerning } from "@/constants/ui";
import { useColors } from "@/hooks/use-theme";
import { dynamicFont } from "@/lib/dynamic-font";
import { maskOtp } from "@/lib/masks";

export function OtpField({
  text,
  hint,
  onChange,
  onVerify,
  returnKeyType = "done",
  isVerifying,
  invalidCode,
}: Pick<TextInputProps, "returnKeyType"> & {
  text: TextFieldState;
  hint: string;
  onChange: (digits: string) => void;
  onVerify?: () => void;
  isVerifying: boolean;
  invalidCode: boolean;
}) {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  return (
    <Column
      style={{ width: "100%" }}
      modifiers={
        invalidCode
          ? [
              strokeBorder({
                content: colors.destructive,
                shape: "capsule",
                style: { lineWidth: 2 },
              }),
            ]
          : []
      }
    >
      <CapsuleTextField
        value={text}
        placeholder="000000"
        onChangeText={(raw) => {
          "worklet";
          const digits = maskOtp(raw);
          text.set(digits);
          scheduleOnRN(onChange, digits);
        }}
        autoFocus
        keyboardType={process.env.EXPO_OS === "android" ? "number-pad" : "ascii-capable-number-pad"}
        autoComplete="one-time-code"
        textAlign="center"
        returnKeyType={returnKeyType}
        onSubmitEditing={() => {
          if (!isVerifying) onVerify?.();
        }}
        accessibilityLabel="Verification code"
        hint={hint}
        modifiers={[
          dynamicFont({ size: 24, mono: true }),
          monospacedDigit(),
          kerning(otpKerning(fontScale)),
          dynamicTypeSize({ max: DynamicType.otp }),
        ]}
      />
    </Column>
  );
}

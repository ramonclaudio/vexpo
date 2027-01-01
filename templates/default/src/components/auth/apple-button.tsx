import { useWindowDimensions } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import { Column, RNHostView } from "@expo/ui";

import { ButtonTokens } from "@/constants/layout";
import { useColorScheme } from "@/hooks/use-theme";

const MAX_SCALE = 1.6;

export function AppleButton({
  type,
  onPress,
  disabled,
}: {
  type: AppleAuthentication.AppleAuthenticationButtonType;
  onPress: () => void;
  disabled?: boolean;
}) {
  const colorScheme = useColorScheme();
  const { fontScale } = useWindowDimensions();
  const height = ButtonTokens.height * Math.min(Math.max(fontScale, 1), MAX_SCALE);
  return (
    <Column style={{ width: "100%", height }}>
      <RNHostView>
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={type}
          buttonStyle={
            colorScheme === "dark"
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={height / 2}
          style={{ width: "100%", height: "100%", opacity: disabled ? 0.5 : 1 }}
          accessibilityState={{ disabled: disabled ?? false }}
          onPress={disabled ? () => {} : onPress}
        />
      </RNHostView>
    </Column>
  );
}

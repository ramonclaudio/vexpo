import { type ComponentProps } from "react";
import { Column } from "@expo/ui";

import { Pressable, type PressableProps } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { ButtonTokens, TouchTarget } from "@/constants/layout";
import { useColors } from "@/hooks/use-theme";

type CapsuleButtonProps = Pick<PressableProps, "onPress" | "disabled" | "inputLabels"> & {
  label: string;
  destructive?: boolean;
  filled?: boolean;
};

function CapsuleButton({
  prominent = false,
  label,
  onPress,
  disabled = false,
  destructive = false,
  filled = true,
  inputLabels,
}: CapsuleButtonProps & { prominent?: boolean }) {
  const colors = useColors();
  return (
    <Pressable
      disabled={disabled}
      minHeight={ButtonTokens.height}
      inputLabels={inputLabels}
      style={{
        width: "100%",
        borderRadius: ButtonTokens.height / 2,
        opacity: disabled ? 0.5 : 1,
        ...(filled ? { backgroundColor: prominent ? colors.primary : colors.muted } : {}),
      }}
      onPress={onPress}
    >
      <Text
        size={ButtonTokens.fontSize}
        weight={prominent ? ButtonTokens.fontWeight : ButtonTokens.secondaryFontWeight}
        color={
          prominent
            ? colors.primaryForeground
            : destructive
              ? colors.destructive
              : colors.foreground
        }
        align="center"
      >
        {label}
      </Text>
    </Pressable>
  );
}

export const ProminentButton = (props: CapsuleButtonProps) => (
  <CapsuleButton prominent {...props} />
);

export const SecondaryButton = (props: CapsuleButtonProps) => <CapsuleButton {...props} />;

export function PlainButton({
  label,
  size = 14,
  weight = "semibold",
  color,
  ...props
}: Omit<PressableProps, "children" | "label" | "minHeight"> & { label: string } & Partial<
    Pick<ComponentProps<typeof Text>, "size" | "weight" | "color">
  >) {
  const colors = useColors();
  return (
    <Pressable {...props} minHeight={TouchTarget.min}>
      <Text size={size} weight={weight} color={color ?? colors.mutedForeground}>
        {label}
      </Text>
    </Pressable>
  );
}

export const CenteredPlainButton = (props: ComponentProps<typeof PlainButton>) => (
  <Column alignment="center" style={{ width: "100%" }}>
    <PlainButton {...props} />
  </Column>
);

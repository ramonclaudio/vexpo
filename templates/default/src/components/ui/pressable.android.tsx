import { Row, Shape, TextButton } from "@expo/ui/jetpack-compose";
import { alpha, defaultMinSize, fillMaxWidth, semantics } from "@expo/ui/jetpack-compose/modifiers";

import type { PressableProps } from "@/components/ui/pressable";
import { ButtonTokens } from "@/constants/layout";

const NO_PADDING = { start: 0, top: 0, end: 0, bottom: 0 };

export function Pressable({
  children,
  onPress,
  disabled = false,
  minWidth,
  minHeight,
  label,
  style = {},
  modifiers = [],
}: PressableProps) {
  const { backgroundColor, opacity, width } = style;
  const plainRow = width === "100%" && !backgroundColor;
  const radius = Number(style.borderRadius ?? (plainRow ? 0 : ButtonTokens.height / 2));
  const fill = width === "100%" ? [fillMaxWidth()] : [];
  return (
    <TextButton
      onClick={onPress}
      enabled={!disabled}
      contentPadding={NO_PADDING}
      colors={{ containerColor: backgroundColor, disabledContainerColor: backgroundColor }}
      shape={Shape.RoundedCorner({
        cornerRadii: { topStart: radius, topEnd: radius, bottomStart: radius, bottomEnd: radius },
      })}
      modifiers={[
        ...fill,
        defaultMinSize({ minWidth, minHeight }),
        ...(opacity === undefined ? [] : [alpha(opacity)]),
        ...(label ? [semantics({ contentDescription: label })] : []),
        ...modifiers,
      ]}
    >
      <Row verticalAlignment="center" horizontalArrangement="center" modifiers={fill}>
        {children}
      </Row>
    </TextButton>
  );
}

import { useState } from "react";
import { Row } from "@expo/ui";
import {
  DropdownMenu,
  SegmentedButton,
  SelectableDropdownMenuItem,
  SingleChoiceSegmentedButtonRow,
} from "@expo/ui/jetpack-compose";
import { fillMaxWidth, semantics } from "@expo/ui/jetpack-compose/modifiers";

import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import type { SegmentedToggleProps } from "@/components/ui/segmented-toggle";
import { Text } from "@/components/ui/text";
import { ButtonTokens } from "@/constants/layout";
import { useLargeText } from "@/hooks/use-large-text";
import { useColors } from "@/hooks/use-theme";
import { haptics } from "@/lib/haptics";
import { grow } from "@/lib/modifiers";

const MAX_SEGMENTS = 4;

export function SegmentedToggle<T extends string>({
  value,
  options,
  onChange,
  accessibilityLabel,
  disabled = false,
}: SegmentedToggleProps<T>) {
  const colors = useColors();
  const largeText = useLargeText();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const select = (next: T) => {
    if (next === value) return;
    haptics.selection();
    onChange(next);
  };

  if (largeText || options.length > MAX_SEGMENTS) {
    const current = options.find((option) => option.value === value)?.label ?? "";
    return (
      <DropdownMenu
        expanded={isMenuOpen}
        onDismissRequest={() => setIsMenuOpen(false)}
        color={colors.card}
        cornerRadius={20}
        properties={{ clippingEnabled: false }}
      >
        <DropdownMenu.Trigger>
          <Pressable
            disabled={disabled}
            minHeight={ButtonTokens.height}
            label={`${accessibilityLabel}, ${current}`}
            style={{ width: "100%", backgroundColor: colors.muted }}
            onPress={() => setIsMenuOpen(true)}
          >
            <Row spacing={12} alignment="center" style={{ width: "100%", paddingHorizontal: 16 }}>
              <Text size={16} weight="medium" color={colors.foreground} modifiers={[grow]}>
                {current}
              </Text>
              <Icon name="chevron.down" size={18} color={colors.mutedForeground} />
            </Row>
          </Pressable>
        </DropdownMenu.Trigger>
        <DropdownMenu.Items>
          {options.map((option) => (
            <SelectableDropdownMenuItem
              key={option.value}
              selected={option.value === value}
              colors={{ containerColor: "transparent", selectedContainerColor: colors.muted }}
              onClick={() => {
                setIsMenuOpen(false);
                select(option.value);
              }}
            >
              <SelectableDropdownMenuItem.SelectedLeadingIcon>
                <Icon name="checkmark.circle.fill" size={18} />
              </SelectableDropdownMenuItem.SelectedLeadingIcon>
              <SelectableDropdownMenuItem.Text>
                <Text
                  size={16}
                  weight={option.value === value ? "semibold" : "regular"}
                  color={colors.foreground}
                >
                  {option.label}
                </Text>
              </SelectableDropdownMenuItem.Text>
            </SelectableDropdownMenuItem>
          ))}
        </DropdownMenu.Items>
      </DropdownMenu>
    );
  }

  return (
    <SingleChoiceSegmentedButtonRow
      // Expo bug: the buttons keep their old corners when the number of options changes.
      key={options.length}
      modifiers={[fillMaxWidth(), semantics({ contentDescription: accessibilityLabel })]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <SegmentedButton
            key={option.value}
            selected={selected}
            enabled={!disabled}
            onClick={() => select(option.value)}
            colors={{
              activeContainerColor: colors.primary,
              activeContentColor: colors.primaryForeground,
              activeBorderColor: colors.border,
              inactiveContainerColor: colors.muted,
              inactiveBorderColor: colors.border,
            }}
          >
            <SegmentedButton.Label>
              <Text
                size={14}
                weight="medium"
                color={selected ? colors.primaryForeground : colors.foreground}
              >
                {option.label}
              </Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        );
      })}
    </SingleChoiceSegmentedButtonRow>
  );
}

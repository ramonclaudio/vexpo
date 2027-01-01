import { Column, Row } from "@expo/ui";
import { AnimatedVisibility, EnterTransition, ExitTransition } from "@expo/ui/jetpack-compose";

import type { DisclosureProps } from "@/components/ui/disclosure";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { TouchTarget } from "@/constants/layout";
import { useColors } from "@/hooks/use-theme";
import { grow } from "@/lib/modifiers";

const ENTER = EnterTransition.expandVertically().plus(EnterTransition.fadeIn());
const EXIT = ExitTransition.shrinkVertically().plus(ExitTransition.fadeOut());

export function Disclosure({ label, children, isOpen, onOpenChange }: DisclosureProps) {
  const colors = useColors();
  return (
    <Column style={{ width: "100%", backgroundColor: colors.muted, borderRadius: 20 }}>
      <Pressable
        minHeight={TouchTarget.min}
        label={`${label}, ${isOpen ? "expanded" : "collapsed"}`}
        style={{ width: "100%", borderRadius: 20 }}
        onPress={() => onOpenChange(!isOpen)}
      >
        <Row
          spacing={12}
          alignment="center"
          style={{ width: "100%", paddingHorizontal: 20, paddingVertical: 11 }}
        >
          <Text size={16} weight="medium" color={colors.foreground} modifiers={[grow]}>
            {label}
          </Text>
          <Icon
            name={isOpen ? "chevron.down" : "chevron.right"}
            size={18}
            color={colors.mutedForeground}
          />
        </Row>
      </Pressable>
      <AnimatedVisibility visible={isOpen} enterTransition={ENTER} exitTransition={EXIT}>
        <Column style={{ width: "100%", paddingHorizontal: 20, paddingBottom: 14 }}>
          <Text size={14} color={colors.mutedForeground}>
            {children}
          </Text>
        </Column>
      </AnimatedVisibility>
    </Column>
  );
}

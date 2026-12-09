import { useLocalSearchParams } from "expo-router";
import { Host, ScrollView, Text, VStack, LabeledContent } from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  background,
  foregroundStyle,
  frame,
  padding,
  scrollDismissesKeyboard,
  shapes,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";
import { useDynamicFont } from "@/lib/dynamic-font";

import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { SectionLabel } from "@/components/ui/section-label";
import { Colors } from "@/constants/theme";

export default function LinkedScreen() {
  const dfont = useDynamicFont();
  const params = useLocalSearchParams();

  const entries = Object.entries(params).filter(([, v]) => v != null);

  return (
    <Host seedColor={Colors.primary} style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScrollView modifiers={[scrollDismissesKeyboard("interactively")]}>
        <VStack
          spacing={20}
          alignment="leading"
          modifiers={[padding({ horizontal: 24, top: 24, bottom: 40 })]}
        >
          <VStack spacing={6} alignment="leading">
            <Text
              modifiers={[
                dfont({ size: 22, weight: "bold" }),
                accessibilityAddTraits(["isHeader"]),
              ]}
            >
              Deep link parameters
            </Text>
            <Text modifiers={[dfont({ size: 14 }), foregroundStyle(Colors.mutedForeground)]}>
              {entries.length > 0
                ? "Parameters parsed from the URL are listed below."
                : "Open this screen from a link with query parameters to see them here."}
            </Text>
          </VStack>

          {entries.length > 0 ? (
            <VStack spacing={8} alignment="leading" modifiers={[frame({ maxWidth: Infinity })]}>
              <SectionLabel>PARAMS</SectionLabel>
              <VStack
                spacing={0}
                alignment="leading"
                modifiers={[
                  frame({ maxWidth: Infinity }),
                  background(
                    Colors.muted,
                    shapes.roundedRectangle({ cornerRadius: 20, roundedCornerStyle: "continuous" }),
                  ),
                ]}
              >
                {entries.map(([key, value]) => (
                  <LabeledContent
                    key={key}
                    label={
                      <Text
                        modifiers={[dfont({ size: 15 }), foregroundStyle(Colors.mutedForeground)]}
                      >
                        {key}
                      </Text>
                    }
                    modifiers={[
                      frame({ maxWidth: Infinity }),
                      padding({ horizontal: 16, vertical: 12 }),
                    ]}
                  >
                    <Text
                      modifiers={[
                        dfont({ size: 13, design: "monospaced" }),
                        foregroundStyle(Colors.foreground),
                        textSelection(true),
                      ]}
                    >
                      {Array.isArray(value) ? value.join(", ") : String(value)}
                    </Text>
                  </LabeledContent>
                ))}
              </VStack>
            </VStack>
          ) : (
            <ContentUnavailable
              title="No params"
              systemImage="link.badge.plus"
              description="This screen was opened without any parameters."
            />
          )}
        </VStack>
      </ScrollView>
    </Host>
  );
}

import { Host, ScrollView, VStack, Text } from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  foregroundStyle,
  kerning,
  padding,
  frame,
  refreshable,
} from "@expo/ui/swift-ui/modifiers";

import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { readableWidth } from "@/components/ui/page";
import { GUEST_NAME } from "@/convex/constants";
import { authClient } from "@/lib/auth-client";
import { useDynamicFont } from "@/lib/dynamic-font";
import { Colors } from "@/constants/theme";

export default function HomeScreen() {
  const dfont = useDynamicFont();
  const { data: session, refetch } = authClient.useSession();

  const rawName = session?.user?.name;
  const name = !rawName || rawName === GUEST_NAME ? "there" : rawName.split(" ")[0];
  const now = new Date();

  return (
    <Host seedColor={Colors.primary} style={{ flex: 1 }}>
      <ScrollView modifiers={[refreshable(async () => refetch())]}>
        <VStack
          spacing={24}
          alignment="leading"
          modifiers={[padding({ horizontal: 20, top: 16, bottom: 40 }), ...readableWidth]}
        >
          <VStack
            spacing={4}
            alignment="leading"
            modifiers={[frame({ maxWidth: Infinity, alignment: "leading" })]}
          >
            <Text
              date={now}
              dateStyle="date"
              modifiers={[dfont({ size: 14 }), foregroundStyle(Colors.mutedForeground)]}
            />
            <Text
              key={name}
              modifiers={[
                dfont({ size: 32, design: "rounded" }),
                kerning(-0.5),
                accessibilityAddTraits(["isHeader"]),
              ]}
            >
              Hey,{" "}
              <Text modifiers={[dfont({ size: 32, weight: "bold", design: "rounded" })]}>
                {name}
              </Text>
            </Text>
          </VStack>

          <ContentUnavailable
            title="Nothing here yet"
            systemImage="square.dashed"
            description="The README shows how to build your first feature."
          />
        </VStack>
      </ScrollView>
    </Host>
  );
}

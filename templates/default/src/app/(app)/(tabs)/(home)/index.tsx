import { Column, Row } from "@expo/ui";
import { accessibilityElement } from "@expo/ui/swift-ui/modifiers";

import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { Page } from "@/components/ui/page";
import { Text } from "@/components/ui/text";
import { GUEST_NAME } from "@/convex/constants";
import { authClient } from "@/lib/auth-client";
import { useColors } from "@/hooks/use-theme";
import { useEdgeInsets } from "@/hooks/use-edge-insets";

export default function HomeScreen() {
  const colors = useColors();
  const { top } = useEdgeInsets();
  const { data: session, refetch } = authClient.useSession();

  const rawName = session?.user?.name;
  const name = !rawName || rawName === GUEST_NAME ? "there" : rawName.split(" ")[0];

  return (
    <Page top={top + 16} spacing={24} anchored={false} onRefresh={async () => refetch()}>
      <Column spacing={4}>
        <Text size={14} color={colors.mutedForeground}>
          {new Date().toLocaleDateString(undefined, { dateStyle: "long" })}
        </Text>
        <Row spacing={8} modifiers={[accessibilityElement("combine")]}>
          <Text header size={32} letterSpacing={-0.5}>
            Hey,
          </Text>
          <Text header size={32} weight="bold" letterSpacing={-0.5}>
            {name}
          </Text>
        </Row>
      </Column>

      <ContentUnavailable
        title="Nothing here yet"
        systemImage="square.dashed"
        description="The README shows how to build your first feature."
      />
    </Page>
  );
}

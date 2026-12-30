import { Box, Column, Image, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import {
  background,
  cornerRadius,
  fillMaxSize,
  openURL,
  paddingAll,
  size,
  width,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";

import type { StatusWidgetProps } from "@/widgets/status-widget";

// Expo bug: it doesn't redraw when dark mode changes, so it's always dark. expo/expo#55833
const StatusWidget = (props: StatusWidgetProps) => {
  "widget";
  return (
    <Box
      contentAlignment="centerStart"
      modifiers={[
        fillMaxSize(),
        background("#171717"),
        cornerRadius(24),
        ...(props.url ? [openURL(props.url)] : []),
        paddingAll(16),
      ]}
    >
      <Row verticalAlignment="center">
        {props.avatar ? (
          <Image
            source={{ uri: props.avatar }}
            contentScale="crop"
            contentDescription=""
            modifiers={[size(48, 48), cornerRadius(24)]}
          />
        ) : null}
        {props.avatar ? <Spacer modifiers={[width(12)]} /> : null}
        <Column>
          <Text color="#FAFAFA" maxLines={2} style={{ fontSize: 16, fontWeight: "bold" }}>
            {props.headline}
          </Text>
          <Text color="#A1A1A1" maxLines={1} style={{ fontSize: 13 }}>
            {props.detail}
          </Text>
        </Column>
      </Row>
    </Box>
  );
};

export default createWidget<StatusWidgetProps>("StatusWidget", StatusWidget, {
  headline: "Signed out",
  detail: "Open the app to sign in",
});

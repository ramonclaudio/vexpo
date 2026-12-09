import { HStack, Image, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  aspectRatio,
  clipShape,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  privacySensitive,
  resizable,
  widgetAccentedRenderingMode,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { PlatformColor } from "react-native";

type StatusWidgetProps = {
  headline: string;
  detail: string;
  avatar?: string;
};

const StatusWidget = (
  props: StatusWidgetProps,
  environment: WidgetEnvironment,
) => {
  "widget";
  const family = environment.widgetFamily;
  const fullColor =
    environment.widgetRenderingMode !== "accented" &&
    environment.widgetRenderingMode !== "vibrant";
  const lockScreen =
    family === "accessoryRectangular" || family === "accessoryInline";
  const backdrop = containerBackground(
    fullColor && !lockScreen ? PlatformColor("systemBackground") : "clear",
    "widget",
  );

  if (family === "accessoryInline") {
    return (
      <Text modifiers={[privacySensitive(), backdrop]}>{props.headline}</Text>
    );
  }

  const avatar = (size: number) =>
    props.avatar ? (
      <Image
        uiImage={props.avatar}
        modifiers={[
          resizable(),
          widgetAccentedRenderingMode("accentedDesaturated"),
          aspectRatio({ contentMode: "fill" }),
          frame({ width: size, height: size }),
          clipShape("circle"),
          privacySensitive(),
          accessibilityHidden(true),
        ]}
      />
    ) : (
      <Image
        systemName="person.crop.circle.fill"
        size={size}
        modifiers={[
          foregroundStyle({ type: "hierarchical", style: "secondary" }),
          frame({ width: size, height: size }),
          accessibilityHidden(true),
        ]}
      />
    );

  // Don't use a point size here, it opts the widget out of Larger Text.
  const headline = (lines: number) => (
    <Text
      modifiers={[
        font({ textStyle: "body", weight: "bold" }),
        lineLimit(lines),
        privacySensitive(),
      ]}
    >
      {props.headline}
    </Text>
  );
  // A hex here would sit outside the palette and its contrast test.
  const detail = (
    <Text
      modifiers={[
        font({ textStyle: "footnote" }),
        foregroundStyle({ type: "hierarchical", style: "secondary" }),
        lineLimit(1),
      ]}
    >
      {props.detail}
    </Text>
  );

  if (family === "accessoryRectangular") {
    return (
      <HStack spacing={8} modifiers={[backdrop]}>
        {avatar(32)}
        <VStack spacing={2} alignment="leading">
          {headline(1)}
          {detail}
        </VStack>
        <Spacer />
      </HStack>
    );
  }

  if (family === "systemMedium") {
    return (
      <HStack spacing={16} modifiers={[backdrop]}>
        {avatar(64)}
        <VStack spacing={4} alignment="leading">
          {headline(1)}
          {detail}
        </VStack>
        <Spacer />
      </HStack>
    );
  }

  return (
    <VStack
      spacing={4}
      alignment="leading"
      modifiers={[
        frame({ maxWidth: Infinity, alignment: "leading" }),
        backdrop,
      ]}
    >
      {avatar(44)}
      <Spacer />
      {headline(2)}
      {detail}
    </VStack>
  );
};

export default createWidget<StatusWidgetProps>("StatusWidget", StatusWidget, {
  headline: "Signed out",
  detail: "Tap to sign in",
});

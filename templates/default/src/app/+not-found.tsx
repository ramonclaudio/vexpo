import { useRouter, Stack } from "expo-router";
import { Host, VStack, Spacer } from "@expo/ui/swift-ui";
import { padding } from "@expo/ui/swift-ui/modifiers";
import { ProminentButton } from "@/components/ui/capsule-button";
import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { readableWidth } from "@/components/ui/page";
import { Colors } from "@/constants/theme";
import { FontFamily } from "@/constants/layout";

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <>
      <Stack.Header />
      <Stack.Title style={{ fontFamily: FontFamily.semiBold }}>Lost?</Stack.Title>
      <Stack.Screen.BackButton displayMode="minimal" />
      <Host seedColor={Colors.primary} style={{ flex: 1 }}>
        <VStack
          spacing={20}
          alignment="center"
          modifiers={[padding({ horizontal: 24, vertical: 32 }), ...readableWidth]}
        >
          <Spacer />
          <ContentUnavailable
            title="This page doesn't exist"
            systemImage="questionmark.circle"
            description="The page you were looking for moved or was never here."
          />
          <ProminentButton label="Take me home" onPress={() => router.replace("/")} />
          <Spacer />
        </VStack>
      </Host>
    </>
  );
}

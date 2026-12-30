import { useRouter, Stack } from "expo-router";
import { ProminentButton } from "@/components/ui/capsule-button";
import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { Page } from "@/components/ui/page";
import { FontFamily } from "@/constants/layout";

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <>
      <Stack.Header />
      <Stack.Title style={{ fontFamily: FontFamily.semiBold }}>Lost?</Stack.Title>
      <Stack.Screen.BackButton displayMode="minimal" />
      <Page centered top={32}>
        <ContentUnavailable
          title="This page doesn't exist"
          systemImage="questionmark.circle"
          description="The page you were looking for moved or was never here."
        />
        <ProminentButton label="Take me home" onPress={() => router.replace("/")} />
      </Page>
    </>
  );
}

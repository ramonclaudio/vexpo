import { useState } from "react";
import { useRouter, Stack, type Href } from "expo-router";
import { Column, Row } from "@expo/ui";
import { frame, scrollTargetBehavior, scrollTargetLayout } from "@expo/ui/swift-ui/modifiers";

import { useAuthStatus } from "@/hooks/use-auth-status";
import { useColors } from "@/hooks/use-theme";
import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { HelperText } from "@/components/ui/helper-text";
import { Icon } from "@/components/ui/icon";
import { Page } from "@/components/ui/page";
import { Pressable } from "@/components/ui/pressable";
import { SectionLabel } from "@/components/ui/section-label";
import { Text } from "@/components/ui/text";
import type { IconName } from "@/constants/material-icons";
import { grow } from "@/lib/modifiers";

type Destination = {
  title: string;
  subtitle: string;
  icon: IconName;
  href: Href;
  keywords: string;
  accountOnly?: true;
};

const DESTINATIONS: readonly Destination[] = [
  {
    title: "Home",
    subtitle: "Your start screen",
    icon: "house.fill",
    href: "/(app)/(tabs)/(home)",
    keywords: "home start",
  },
  {
    title: "Settings",
    subtitle: "Account, preferences, and devices",
    icon: "gearshape.fill",
    href: "/(app)/(tabs)/settings",
    keywords: "settings options config",
  },
  {
    title: "Preferences",
    subtitle: "Theme and haptics",
    icon: "slider.horizontal.3",
    href: "/(app)/(tabs)/settings/preferences",
    keywords: "preferences theme dark light haptics accessibility",
  },
  {
    title: "Profile",
    subtitle: "Name, username, email, bio, avatar",
    icon: "person.crop.circle.fill",
    href: "/(app)/profile",
    keywords: "profile name username email bio avatar account",
  },
  {
    title: "Active sessions",
    subtitle: "Devices currently signed in",
    icon: "list.bullet.rectangle.portrait.fill",
    href: "/(app)/sessions",
    keywords: "sessions devices logout signed in revoke",
    accountOnly: true,
  },
  {
    title: "Help",
    subtitle: "FAQ and support",
    icon: "questionmark.circle.fill",
    href: "/(app)/help",
    keywords: "help faq support contact email issue",
  },
  {
    title: "Privacy",
    subtitle: "What happens with your data",
    icon: "lock.shield.fill",
    href: "/(app)/privacy",
    keywords: "privacy data tracking apple labels",
  },
];

const SIGN_UP_DESTINATION: Destination = {
  title: "Create an account",
  subtitle: "Keep your data and get it on your next device",
  icon: "person.crop.circle.badge.plus",
  href: "/(app)/auth/sign-up" as Destination["href"],
  keywords: "create account sign up register guest upgrade save data sign in",
};

function score(d: Destination, query: string): number {
  if (query.length === 0) return 0;
  const q = query.toLowerCase();
  const title = d.title.toLowerCase();
  if (title === q) return 100;
  if (title.startsWith(q)) return 80;
  if (title.includes(q)) return 60;
  if (d.subtitle.toLowerCase().includes(q)) return 40;
  if (d.keywords.toLowerCase().includes(q)) return 20;
  return 0;
}

function DestinationRow({ title, subtitle, icon, href }: Destination) {
  const colors = useColors();
  const router = useRouter();
  return (
    <Pressable
      style={{ width: "100%", backgroundColor: colors.muted, borderRadius: 32 }}
      onPress={() => router.push(href)}
    >
      <Row
        spacing={14}
        alignment="center"
        style={{ width: "100%", paddingHorizontal: 16, paddingVertical: 12 }}
      >
        <Icon name={icon} size={20} modifiers={[frame({ minWidth: 28 })]} />
        <Column spacing={2} modifiers={[grow]}>
          <Text size={16} weight="medium" color={colors.foreground}>
            {title}
          </Text>
          <Text size={13} color={colors.mutedForeground}>
            {subtitle}
          </Text>
        </Column>
        <Icon name="chevron.right" size={13} color={colors.mutedForeground} />
      </Row>
    </Pressable>
  );
}

export default function SearchScreen() {
  const [query, setQuery] = useState("");
  const colors = useColors();
  const { isGuest } = useAuthStatus();

  const destinations = isGuest
    ? [SIGN_UP_DESTINATION, ...DESTINATIONS.filter((d) => !d.accountOnly)]
    : DESTINATIONS;
  const trimmed = query.trim();
  const results = trimmed
    ? destinations
        .map((d) => ({ d, s: score(d, trimmed) }))
        .filter(({ s }) => s > 0)
        .sort((a, b) => b.s - a.s)
        .map(({ d }) => d)
    : destinations;

  return (
    <>
      <Stack.SearchBar
        placement="automatic"
        hideNavigationBar={false}
        placeholder="Search screens"
        textColor={colors.foreground}
        hintTextColor={colors.mutedForeground}
        headerIconColor={colors.foreground}
        onChangeText={(e) => setQuery(e.nativeEvent.text)}
      />
      <Page
        top={16}
        spacing={12}
        anchored={false}
        modifiers={[scrollTargetBehavior("viewAligned")]}
      >
        {results.length === 0 ? (
          <ContentUnavailable
            title="No results"
            systemImage="magnifyingglass"
            description={`Nothing matches "${trimmed}"`}
          />
        ) : (
          <Column spacing={8} style={{ width: "100%" }} modifiers={[scrollTargetLayout()]}>
            <SectionLabel>{trimmed ? "RESULTS" : "JUMP TO"}</SectionLabel>
            {results.map((d) => (
              <DestinationRow key={d.title} {...d} />
            ))}
          </Column>
        )}

        {trimmed ? null : (
          <HelperText style={{ paddingHorizontal: 8, paddingTop: 4 }}>
            Type to find any screen.
          </HelperText>
        )}
      </Page>
    </>
  );
}

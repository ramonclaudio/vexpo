import type { ConfigContext, ExpoConfig } from "expo/config";

import { APP_LINK_PATHS } from "./convex/constants.ts";

const CONVEX_SITE_HOST =
  process.env.EXPO_PUBLIC_CONVEX_SITE_URL?.replace(/^https?:\/\//, "") ?? "example.convex.site";

export default ({ config }: ConfigContext): ExpoConfig => {
  const BUNDLE_ID = config.ios?.bundleIdentifier;
  const PACKAGE = config.android?.package;

  if (process.env.EAS_BUILD === "true") {
    const isAndroidBuild = process.env.EAS_BUILD_PLATFORM === "android";
    const missing = [
      !process.env.EXPO_PUBLIC_CONVEX_URL && "EXPO_PUBLIC_CONVEX_URL",
      !process.env.EXPO_PUBLIC_CONVEX_SITE_URL && "EXPO_PUBLIC_CONVEX_SITE_URL",
      isAndroidBuild && !PACKAGE && "android.package",
      !isAndroidBuild && !BUNDLE_ID && "ios.bundleIdentifier",
      !isAndroidBuild && !config.ios?.appleTeamId && "ios.appleTeamId",
    ].filter(Boolean);
    if (missing.length > 0) {
      throw new Error(
        `Expo build is missing required config: ${missing.join(", ")}. ` +
          "Add the Convex URLs as Expo environment variables (`npx eas-cli@latest env:set`) and set the ids in app.json, then rebuild. " +
          "Shipping without them crashes the app on launch.",
      );
    }
  }

  const projectId = (config.extra as { eas?: { projectId?: string } } | undefined)?.eas
    ?.projectId;

  return {
    ...config,
    name: config.name ?? "",
    slug: config.slug ?? "",
    orientation: "portrait",
    userInterfaceStyle: "automatic",
    backgroundColor: "#0A0A0A",
    platforms: ["ios", "android"],
    scheme: config.scheme ?? config.slug,
    icon: "./assets/icon.png",
    runtimeVersion: { policy: "fingerprint" },
    updates: {
      enabled: !!projectId,
      ...(projectId ? { url: `https://u.expo.dev/${projectId}` } : {}),
      excludeFromBackup: true,
    },
    ios: {
      ...config.ios,
      icon: "./assets/vexpo.icon",
      supportsTablet: true,
      usesAppleSignIn: true,
      config: { usesNonExemptEncryption: false },
      associatedDomains: [
        `applinks:${CONVEX_SITE_HOST}`,
        `webcredentials:${CONVEX_SITE_HOST}`,
      ],
      privacyManifests: {
        NSPrivacyTracking: false,
        NSPrivacyCollectedDataTypes: [
          {
            NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeEmailAddress",
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
          },
          {
            NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeName",
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
          },
          {
            NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeUserID",
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
          },
          {
            NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypePhotosorVideos",
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
          },
          {
            NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeOtherUserContent",
            NSPrivacyCollectedDataTypeLinked: true,
            NSPrivacyCollectedDataTypeTracking: false,
            NSPrivacyCollectedDataTypePurposes: [
              "NSPrivacyCollectedDataTypePurposeAppFunctionality",
              "NSPrivacyCollectedDataTypePurposeAnalytics",
            ],
          },
        ],
        NSPrivacyAccessedAPITypes: [
          {
            NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
            NSPrivacyAccessedAPITypeReasons: ["CA92.1", "1C8F.1"],
          },
          {
            NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp",
            NSPrivacyAccessedAPITypeReasons: ["C617.1", "0A2A.1", "3B52.1"],
          },
          {
            NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategorySystemBootTime",
            NSPrivacyAccessedAPITypeReasons: ["35F9.1"],
          },
          {
            NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryDiskSpace",
            NSPrivacyAccessedAPITypeReasons: ["E174.1", "85F4.1"],
          },
        ],
      },
    },
    android: {
      ...config.android,
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundImage: "./assets/adaptive-icon-background.png",
        monochromeImage: "./assets/adaptive-icon-monochrome.png",
      },
      predictiveBackGestureEnabled: true,
      blockedPermissions: ["android.permission.SYSTEM_ALERT_WINDOW"],
      intentFilters: [
        {
          action: "VIEW",
          autoVerify: true,
          category: ["BROWSABLE", "DEFAULT"],
          data: APP_LINK_PATHS.map((path) => ({ scheme: "https", host: CONVEX_SITE_HOST, path })),
        },
      ],
    },
    plugins: [
      [
        "expo-router",
        {
          sitemap: false,
        },
      ],
      [
        "expo-splash-screen",
        {
          image: "./assets/splash-image-light.png",
          resizeMode: "contain",
          backgroundColor: "#FFFFFF",
          imageWidth: 200,
          dark: {
            image: "./assets/splash-image-dark.png",
            backgroundColor: "#0A0A0A",
          },
          android: { exitAnimation: "system-on-android-12-13" },
        },
      ],
      ["expo-font", { fonts: ["./assets/fonts"] }],
      ["expo-build-properties", { android: { enableMinifyInReleaseBuilds: true, enableShrinkResourcesInReleaseBuilds: true, gifEnabled: false, webpEnabled: false } }],
      [
        "expo-image-picker",
        {
          photosPermission: "Allow $(PRODUCT_NAME) to access your photos for profile pictures.",
          cameraPermission: "Allow $(PRODUCT_NAME) to take photos for profile pictures.",
          microphonePermission: false,
        },
      ],
      [
        "expo-local-authentication",
        {
          faceIDPermission: "Allow $(PRODUCT_NAME) to use Face ID to confirm sensitive actions.",
        },
      ],
      ["expo-secure-store", { faceIDPermission: false }],
      ["expo-notifications", { icon: "./assets/notification-icon.png", color: "#0A0A0A" }],
      [
        "expo-widgets",
        {
          ...(BUNDLE_ID
            ? {
                bundleIdentifier: `${BUNDLE_ID}.ExpoWidgetsTarget`,
                groupIdentifier: `group.${BUNDLE_ID}`,
              }
            : {}),
          enableAndroid: true,
          widgets: [
            {
              name: "StatusWidget",
              displayName: config.name,
              description: "Your account at a glance.",
              ios: {
                supportedFamilies: ["systemSmall", "systemMedium", "accessoryRectangular", "accessoryInline"],
                initialLayout: "src/widgets/status-widget.tsx",
              },
              android: {
                minWidth: 180,
                minHeight: 60,
                targetCellWidth: 3,
                targetCellHeight: 1,
                initialLayout: "src/widgets/status-widget.android.tsx",
              },
            },
          ],
        },
      ],
      [
        "expo-dev-client",
        {
          skipOnboarding: true,
          showMenuAtLaunch: false,
          toolsButton: false,
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
  };
};

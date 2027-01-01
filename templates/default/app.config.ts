import type { ConfigContext, ExpoConfig } from "expo/config";

const IS_DEV = process.env.APP_VARIANT === "development";
const CONVEX_SITE_HOST =
  process.env.EXPO_PUBLIC_CONVEX_SITE_URL?.replace(/^https?:\/\//, "") ?? "example.convex.site";

export default ({ config }: ConfigContext): ExpoConfig => {
  const APP_NAME = config.name ?? "";
  const SCHEME = config.scheme ?? config.slug;
  const BUNDLE_ID = config.ios?.bundleIdentifier;
  const IOS_BUNDLE_ID = IS_DEV && BUNDLE_ID ? `${BUNDLE_ID}.dev` : BUNDLE_ID;

  if (process.env.EAS_BUILD === "true") {
    const missing = [
      !process.env.EXPO_PUBLIC_CONVEX_URL && "EXPO_PUBLIC_CONVEX_URL",
      !process.env.EXPO_PUBLIC_CONVEX_SITE_URL && "EXPO_PUBLIC_CONVEX_SITE_URL",
      !BUNDLE_ID && "ios.bundleIdentifier",
      !config.ios?.appleTeamId && "ios.appleTeamId",
    ].filter(Boolean);
    if (missing.length > 0) {
      throw new Error(
        `Expo build is missing required config: ${missing.join(", ")}. ` +
          "Add the Convex URLs as Expo environment variables (`npx eas-cli@latest env:set`) and set ios.bundleIdentifier and ios.appleTeamId in app.json, then rebuild. " +
          "Shipping without them crashes the app on launch.",
      );
    }
  }

  const projectId = (config.extra as { eas?: { projectId?: string } } | undefined)?.eas
    ?.projectId;

  return {
    ...config,
    name: IS_DEV ? `${APP_NAME} (Dev)` : APP_NAME,
    slug: config.slug ?? "",
    orientation: "portrait",
    userInterfaceStyle: "automatic",
    backgroundColor: "#0A0A0A",
    platforms: ["ios"],
    scheme: IS_DEV ? `${SCHEME}dev` : SCHEME,
    icon: "./assets/icon.png",
    runtimeVersion: { policy: "fingerprint" },
    updates: {
      enabled: !!projectId,
      ...(projectId ? { url: `https://u.expo.dev/${projectId}` } : {}),
      excludeFromBackup: true,
    },
    ios: {
      ...config.ios,
      useCocoaPods: false,
      icon: "./assets/vexpo.icon",
      bundleIdentifier: IOS_BUNDLE_ID,
      supportsTablet: true,
      usesAppleSignIn: true,
      config: { usesNonExemptEncryption: false },
      infoPlist: {
        LSApplicationQueriesSchemes: ["mailto"],
      },
      associatedDomains: [
        `applinks:${CONVEX_SITE_HOST}`,
        `webcredentials:${CONVEX_SITE_HOST}${IS_DEV ? "?mode=developer" : ""}`,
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
        },
      ],
      ["expo-font", { fonts: ["./assets/fonts"] }],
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
      [
        "expo-widgets",
        {
          ...(IOS_BUNDLE_ID
            ? {
                bundleIdentifier: `${IOS_BUNDLE_ID}.ExpoWidgetsTarget`,
                groupIdentifier: `group.${IOS_BUNDLE_ID}`,
              }
            : {}),
          widgets: [
            {
              name: "StatusWidget",
              displayName: APP_NAME,
              description: "Your account at a glance.",
              ios: {
                supportedFamilies: ["systemSmall", "systemMedium", "accessoryRectangular", "accessoryInline"],
                initialLayout: "src/widgets/status-widget.tsx",
              },
            },
          ],
        },
      ],
      [
        "expo-dev-client",
        {
          launchMode: "most-recent",
          addGeneratedScheme: IS_DEV,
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

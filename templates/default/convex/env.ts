import app from "../app.json";

const { expo } = app as { expo: { name: string; slug: string; scheme?: string } };

const optional = (key: string, fallback: string): string => process.env[key] ?? fallback;

const required = (key: string): string => {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required env var: ${key}`);
  return value;
};

const bool = (key: string, fallback: boolean): boolean => {
  const v = process.env[key];
  if (v === undefined) return fallback;
  return v === "true" || v === "1";
};

const list = (key: string): string[] =>
  (process.env[key] ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

export const env = {
  get convexSiteUrl() {
    return required("CONVEX_SITE_URL");
  },
  get authSecret() {
    return required("BETTER_AUTH_SECRET");
  },
  siteUrl: optional("SITE_URL", `${expo.scheme ?? expo.slug}://`),
  appName: optional("APP_NAME", expo.name),
  email: {
    get from() {
      return required("EMAIL_FROM");
    },
  },
  requireEmailVerification: bool("REQUIRE_EMAIL_VERIFICATION", false),
  guestMode: bool("GUEST_MODE", true),
  pushNotifications: bool("PUSH_NOTIFICATIONS", false),
  get android() {
    return {
      package: optional("ANDROID_PACKAGE", ""),
      certificates: list("ANDROID_SHA256_FINGERPRINTS"),
    };
  },
} as const;

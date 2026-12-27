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
  get appAttest() {
    const environment = process.env.APP_ATTEST;
    if (!environment) return null;
    if (environment !== "production" && environment !== "development") {
      throw new Error("APP_ATTEST must be production or development");
    }
    return { environment, appId: `${required("APPLE_TEAM_ID")}.${required("APP_BUNDLE_ID")}` } as const;
  },
} as const;

import { Buffer } from "node:buffer";
import { spawnSync } from "node:child_process";
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const SECRET_DAYS = 180;
const environment = process.env.ROTATE_ENVIRONMENT ?? "production";
if (environment === "development") process.env.APP_VARIANT = "development";
else delete process.env.APP_VARIANT;

const { getConfig } = createRequire(import.meta.url)("expo/config");
const { exp } = getConfig(process.cwd(), { skipSDKVersionRequirement: true });

const clientId = exp.ios?.bundleIdentifier;
const teamId = exp.ios?.appleTeamId;
const keyId = process.env.APPLE_KEY_ID;
const keyPath = process.env.APPLE_SIGN_IN_KEY;

const missing = [
  !clientId && "ios.bundleIdentifier in app.json",
  !teamId && "ios.appleTeamId in app.json",
  !keyId && `APPLE_KEY_ID in the ${environment} Expo environment variables`,
  !keyPath && `APPLE_SIGN_IN_KEY (the .p8 file) in the ${environment} Expo environment variables`,
].filter(Boolean);
if (missing.length > 0) {
  console.error(`Missing: ${missing.join(", ")}`);
  process.exit(1);
}

const now = Math.floor(Date.now() / 1000);
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const signingInput = `${encode({ alg: "ES256", kid: keyId })}.${encode({
  iss: teamId,
  iat: now,
  exp: now + SECRET_DAYS * 86400,
  aud: "https://appleid.apple.com",
  sub: clientId,
})}`;
const signature = createSign("SHA256")
  .update(signingInput)
  .sign({ key: readFileSync(keyPath, "utf8"), dsaEncoding: "ieee-p1363" })
  .toString("base64url");

const values = {
  APP_BUNDLE_ID: clientId,
  APPLE_CLIENT_ID: clientId,
  APPLE_TEAM_ID: teamId,
  APPLE_CLIENT_SECRET: `${signingInput}.${signature}`,
};
for (const [name, value] of Object.entries(values)) {
  const result = spawnSync("npx", ["convex", "env", "set", name], {
    input: value,
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const expires = new Date((now + SECRET_DAYS * 86400) * 1000).toDateString();
console.log(`Set the Sign in with Apple client secret for ${clientId}. It expires on ${expires}.`);

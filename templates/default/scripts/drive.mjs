import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

process.env.APP_VARIANT = "development";

const root = process.cwd();
const statePath = path.join(root, ".expo", "drive.json");
const flowDir = path.join(root, "scripts", "drive");
const [command, ...args] = process.argv.slice(2);

function fail(message) {
  console.error(message);
  process.exit(1);
}

function run(file, fileArgs, options = {}) {
  const result = spawnSync(file, fileArgs, { encoding: "utf8", ...options });
  if (result.error) fail(`${file}: ${result.error.message}`);
  if (result.status !== 0) fail(`${file} ${fileArgs[0]} failed:\n${result.stderr || result.stdout}`);
  return result.stdout;
}

function appConfig() {
  const { getConfig } = createRequire(import.meta.url)("expo/config");
  const { exp } = getConfig(root, { skipSDKVersionRequirement: true });
  if (!exp.ios?.bundleIdentifier) fail("Set ios.bundleIdentifier in app.json first.");
  return { appId: exp.ios.bundleIdentifier, scheme: Array.isArray(exp.scheme) ? exp.scheme[0] : exp.scheme };
}

function device() {
  if (process.env.DRIVE_DEVICE) return process.env.DRIVE_DEVICE;
  const { devices } = JSON.parse(run("xcrun", ["simctl", "list", "devices", "booted", "-j"]));
  const booted = Object.values(devices).flat()[0];
  if (!booted) fail("No booted simulator. Run `npm run ios` first.");
  return booted.udid;
}

function maestro() {
  const onPath = spawnSync("maestro", ["--version"], { encoding: "utf8" });
  if (!onPath.error) return "maestro";
  const installed = path.join(homedir(), ".maestro", "bin", "maestro");
  if (existsSync(installed)) return installed;
  fail("Maestro isn't installed: https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli");
}

function option(name) {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

function screenshot(udid, file) {
  run("xcrun", ["simctl", "io", udid, "screenshot", path.resolve(file)]);
  console.log(path.resolve(file));
}

function seed() {
  const email = process.env.DRIVE_EMAIL ?? "drive@example.test";
  const password = randomBytes(18).toString("base64url");
  const convex = path.join(root, "node_modules", ".bin", "convex");
  run(convex, [
    "run",
    "admin:createReviewAccount",
    JSON.stringify({ email, password, name: "Drive", reset: true }),
  ]);
  mkdirSync(path.dirname(statePath), { recursive: true });
  writeFileSync(statePath, JSON.stringify({ email, password }, null, 2) + "\n", { mode: 0o600 });
  console.log(`Seeded ${email} on the dev deployment.`);
}

function flow(udid, name, env) {
  const vars = Object.entries({ MAESTRO_APP_ID: appConfig().appId, ...env }).flatMap(
    ([key, value]) => ["-e", `${key}=${value}`],
  );
  const result = spawnSync(
    maestro(),
    ["--device", udid, "test", ...vars, path.join(flowDir, `${name}.yaml`)],
    { stdio: "inherit", env: { ...process.env, MAESTRO_CLI_NO_ANALYTICS: "1" } },
  );
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function signIn() {
  if (!existsSync(statePath)) fail("Run `npm run drive -- seed` first.");
  const { email, password } = JSON.parse(readFileSync(statePath, "utf8"));
  flow(device(), "sign-in", { DRIVE_EMAIL: email, DRIVE_PASSWORD: password });
}

async function open() {
  const route = args.find((arg) => arg.startsWith("/"));
  if (!route) fail("Usage: npm run drive -- open /settings [--shot file.png] [--wait ms]");
  const udid = device();
  flow(udid, "open", { DRIVE_URL: `${appConfig().scheme}://${route.slice(1)}` });
  await sleep(Number(option("--wait") ?? 2000));
  const shot = option("--shot");
  if (shot) screenshot(udid, shot);
}

switch (command) {
  case "seed":
    seed();
    break;
  case "sign-in":
    signIn();
    break;
  case "open":
    await open();
    break;
  case "shot":
    screenshot(device(), args[0] ?? "screenshot.png");
    break;
  default:
    fail("Usage: npm run drive -- <seed | sign-in | open /route [--shot file.png] | shot file.png>");
}

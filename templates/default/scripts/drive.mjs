import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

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

function appConfig(id) {
  const { getConfig } = createRequire(import.meta.url)("expo/config");
  const { exp } = getConfig(root, { skipSDKVersionRequirement: true });
  const appId = isSimulator(id) ? exp.ios?.bundleIdentifier : exp.android?.package;
  if (!appId) fail("Set ios.bundleIdentifier and android.package in app.json first.");
  return { appId, scheme: Array.isArray(exp.scheme) ? exp.scheme[0] : exp.scheme };
}

const isSimulator = (id) => /^[0-9A-F]{8}(-[0-9A-F]{4}){3}-[0-9A-F]{12}$/i.test(id);

function adb() {
  const sdk = process.env.ANDROID_HOME ?? path.join(homedir(), "Library", "Android", "sdk");
  const installed = path.join(sdk, "platform-tools", "adb");
  return existsSync(installed) ? installed : "adb";
}

function bootedSimulator() {
  const result = spawnSync("xcrun", ["simctl", "list", "devices", "booted", "-j"], { encoding: "utf8" });
  if (result.error || result.status !== 0) return undefined;
  return Object.values(JSON.parse(result.stdout).devices).flat()[0]?.udid;
}

function connectedAndroid() {
  const result = spawnSync(adb(), ["devices"], { encoding: "utf8" });
  return result.stdout?.match(/^(\S+)\tdevice$/m)?.[1];
}

function device() {
  const id = process.env.DRIVE_DEVICE ?? bootedSimulator() ?? connectedAndroid();
  if (!id)
    fail(
      "No simulator or Android device is running. Run `npm run ios` or `npm run android` first.",
    );
  return id;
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

function screenshot(id, file) {
  if (isSimulator(id)) {
    run("xcrun", ["simctl", "io", id, "screenshot", path.resolve(file)]);
  } else {
    const output = run(adb(), ["-s", id, "exec-out", "screencap", "-p"], {
      encoding: "buffer",
      maxBuffer: 2 ** 26,
    });
    writeFileSync(path.resolve(file), output.subarray(output.indexOf("\x89PNG", 0, "latin1")));
  }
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

function flow(id, name, env) {
  const vars = Object.entries({ MAESTRO_APP_ID: appConfig(id).appId, ...env }).flatMap(
    ([key, value]) => ["-e", `${key}=${value}`],
  );
  const result = spawnSync(
    maestro(),
    ["--device", id, "test", ...vars, path.join(flowDir, `${name}.yaml`)],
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
  const id = device();
  flow(id, "open", { DRIVE_URL: `${appConfig(id).scheme}://${route.slice(1)}` });
  await sleep(Number(option("--wait") ?? 2000));
  const shot = option("--shot");
  if (shot) screenshot(id, shot);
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

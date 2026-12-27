This is an Expo/React Native mobile application for iOS only. Prioritize mobile-first patterns and performance.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo SDK, Expo Services, or React Native API:

1. Run `npx @expo/agent-cli docs:search <query>`.
2. If the CLI can't find docs for this SDK, use the major version of `expo` in `package.json` to fetch `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npm start                   # start the dev server
npm run check               # typecheck the app and the Convex functions, lint and test
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run `npm run check` before declaring any task done. It typechecks the app and the Convex functions, lints and runs the tests.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Expo Services

- Use Expo Build (`eas build`, formerly EAS Build) to build and sign the app in the cloud.
- Use Expo Submit (`eas submit`, formerly EAS Submit) to submit builds to the App Store.
- Use Expo Update (`eas update`, formerly EAS Update) to ship over-the-air updates.

Run EAS CLI as `bunx eas-cli <command>` in Bun projects or `npx eas-cli@latest <command>` otherwise. Use that form wherever the docs show `eas <command>`.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If the `ios/` directory does not exist, it is generated (Continuous Native Generation). Never create or edit it by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npm run ios` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## vexpo

- The app is iOS only. Its name, slug, bundle id and Apple team id live in `app.json`. Set `ios.bundleIdentifier` and `ios.appleTeamId` there before the first `npm run ios`, and have Xcode signed in to that team. Sign in with Apple makes Expo CLI sign the app even for the simulator, so without a signing certificate `npm run ios` stops with "No code signing certificates are available to use."
- Start and build with the package scripts (`npm start`, `npm run ios`, `npm run prebuild`), not bare `npx expo start`, `npx expo run:ios` or `npx expo prebuild`. The scripts set `APP_VARIANT=development`. Without it `app.config.ts` resolves the store variant, so the dev build gets the production name, scheme and bundle id. Prefix any other `expo` command that reads the app config with `APP_VARIANT=development`.
- Convex is the backend. Its functions and schema live in `convex/`. Keep `npx convex dev` running while you work: it pushes `convex/` to the dev deployment and regenerates `convex/_generated/`. Set backend secrets with `npx convex env set`.
- Auth is Better Auth on Convex through `@convex-dev/better-auth`, configured in `convex/auth.ts`. Resend sends the auth emails.
- Every screen is SwiftUI through `@expo/ui`: components from `@expo/ui/swift-ui` inside a `Host`, modifiers from `@expo/ui/swift-ui/modifiers`. Docs: https://docs.expo.dev/versions/v58.0.0/sdk/ui/swift-ui/. Size text with `useDynamicFont()` from `src/lib/dynamic-font.ts` and cap it with `dynamicTypeSize({ max: DynamicType.control })` from `src/constants/ui.ts`. Give decorative icons `accessibilityHidden(true)`. The `expo-ui` and `expo-native-ui` Expo Skills cover this library.
- Which screens are reachable comes from one state, `resolveAppGate` in `src/lib/app-gate.ts`, read through `useAppGate` (`loading`, `signed-out`, `welcome`, `app`, `restore`). `src/app/(app)/_layout.tsx` turns it into `Stack.Protected` guards; add a new gated area there, not with redirects inside screens.
- Saved preferences go through `createStorage` and `useStore` in `src/lib/storage.ts`, which read SQLite once and keep the value in memory; clear everything with `clearStorage()`.
- Password limits, the code expiry, username rules and the universal link paths live in `convex/constants.ts` and are imported by both the app and the backend. A new link path goes in `APP_LINK_PATHS` there and in `DeepLinkRoutes` in `src/lib/deep-link.ts`; the typecheck fails until both have it.
- Tests run with `npm test` (Vitest, in `tests/`). They cover logic that needs no device, mostly with random inputs from `fast-check`. `tests/logic.test.ts` has the app gate, storage, codes, usernames and deep links. `tests/backend.test.ts` runs the Convex functions and Better Auth in memory with `convex-test`: the account lifecycle, the sign-in limits, and what guests and accounts pending deletion can't change.
- Shipping runs on Expo Workflows in `.eas/workflows/`. Check one with `npx eas-cli@latest workflow:validate .eas/workflows/<file>.yml`. Ask before running `deploy.yml`, because it ships to TestFlight or to production users; run it with `--ref main` so it builds the pushed commit, not local files. Run with `npx eas-cli@latest workflow:run .eas/workflows/<file>.yml --non-interactive --wait --json`; if a job fails, read it with `npx eas-cli@latest workflow:logs <job id> --non-interactive`. The `eas-workflows` and `eas-app-stores` Expo Skills cover workflows and store submission. The Maestro flows in `.maestro/` cover the signed-out screens and send nothing to the backend; keep new flows that way, and run them on a Release build (`npx expo run:ios --configuration Release`) with `maestro test -e MAESTRO_APP_ID=<bundle id> .maestro`. On the development build the first tap after launch can be lost, which fails `forgot-password.yaml`. Build-time and workflow secrets are Expo environment variables (`npx eas-cli@latest env:set`).
- To see a change on screen, drive the running development build on the booted simulator with `npm run drive`: `seed` creates or resets a test account on the dev deployment, `sign-in` signs it in with Maestro, and `open /settings --shot settings.png` opens a path from `APP_LINK_PATHS` and saves a screenshot. Attach the screenshot as evidence. Its flows live in `scripts/drive/` and use the backend, unlike `.maestro/`.
- Before starting a dev server, check for a running one with `npx expo command:ps --active --json`, and read its output with `npx expo command:events <session id>`.
- In a shell without a terminal, pick the device up front: `npm run ios -- --device "<name or UDID>"`.
- Don't run `expo login` or `eas login`. Ask the user to sign in, or use an `EXPO_TOKEN` access token (https://docs.expo.dev/accounts/programmatic-access/).
- Never read or print `.env*` files, `credentials/`, or any `.p8`, `.p12`, `.key` or `.pem` file.

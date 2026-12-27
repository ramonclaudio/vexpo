# vexpo

When you start an app with `create-expo-app`, you still have to wire up a backend, auth, email and a way to ship it. vexpo does that part for you, for iOS.

You get native SwiftUI screens, a Convex backend, Better Auth (email codes, Sign in with Apple, guest mode), email through Resend, Expo Observe, a home screen widget, and Expo Workflows that ship the app. Push to `main` and Expo deploys Convex, then builds for TestFlight if the native code changed, or sends an over-the-air update if it didn't.

You need a Mac with Xcode 26.4 or newer, Node 22 (22.13 or newer), 24 (24.3 or newer) or 26 and later, an Apple Developer account, a [Convex](https://convex.dev) account, and an [Expo](https://expo.dev) account when you ship. [Resend](https://resend.com) is optional until you want real emails.

## Quick start

```bash
npx create-expo-app my-app --template @ramonclaudio/vexpo
cd my-app
```

Put your bundle id and Apple team id in `app.json` (`ios.bundleIdentifier` and `ios.appleTeamId`), then:

```bash
npx convex dev
```

Leave that running, and in a second terminal:

```bash
npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
npx convex env set APP_BUNDLE_ID com.yourcompany.myapp.dev
npx convex env set APPLE_TEAM_ID ABCDE12345
npm run ios
```

The app opens on the simulator at the sign-in screen. [Run it locally](#run-it-locally) explains each step, and [Ship it](#ship-it) takes it to TestFlight.

Every step uses the Expo, EAS and Convex CLIs directly. This README tells you which command to run and when.

vexpo is an independent project. It isn't made, maintained or endorsed by Expo.

## What Expo does in this app

| Part | Expo piece | Docs |
| --- | --- | --- |
| Every screen is native SwiftUI | `@expo/ui` | [SwiftUI](https://docs.expo.dev/versions/v58.0.0/sdk/ui/swift-ui/) |
| Tabs | Expo Router native tabs | [Native tabs](https://docs.expo.dev/router/advanced/native-tabs/) |
| Home Screen and Lock Screen widget | `expo-widgets` | [Widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/) |
| Liquid Glass surfaces | `expo-glass-effect` | [GlassEffect](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/) |
| Memoization without `useMemo` | React Compiler | [React Compiler](https://docs.expo.dev/guides/react-compiler/) |
| Startup and per-screen performance, plus errors and native crashes (preview) | Expo Observe | [Expo Observe](https://docs.expo.dev/eas/observe/introduction/) |
| Over-the-air updates, with a fingerprint runtime version | Expo Update | [Expo Update](https://docs.expo.dev/eas-update/introduction/), [runtime versions](https://docs.expo.dev/eas-update/runtime-versions/) |
| Build, TestFlight and updates on every deploy | Expo Workflows | [Expo Workflows](https://docs.expo.dev/eas/workflows/introduction/) |
| App Store text, review details and age rating | Expo Metadata (beta) | [Expo Metadata](https://docs.expo.dev/eas/metadata/) |
| Pull request previews in the browser (optional) | Expo Simulators | [Expo Simulators](https://docs.expo.dev/eas/simulators/introduction/) |

## Ship with Expo Workflows

Expo Workflows run your CI/CD on Expo's servers, from YAML files in `.eas/workflows/`. `deploy.yml` runs on every push to `main`, or when you start it by hand:

1. It takes a fingerprint of the native project. This reads your app config first, so a missing bundle id or team stops the run before anything ships.
2. It deploys `convex/` to your production Convex deployment.
3. If a store build with the same fingerprint exists, it publishes the JavaScript as an update to that build. If not, it builds the app and uploads it to TestFlight.
4. If any job fails, it emails you. On an organization account, put your Expo username in `usernames` in `deploy.yml` and `app-review.yml`.

A few words you'll see:

- **Fingerprint**: a hash of everything that ends up in the native app. The same fingerprint means the JavaScript can change without a new build.
- **Update**: new JavaScript and assets that installed apps download on their next launch, with no App Store review.
- **Channel**: the name a build listens on for updates. Store builds use `production`.

`rotate-apple-secret.yml` keeps Sign in with Apple working by signing a new client secret before the old one expires. Seven more workflows are optional (see [Workflows](#workflows)).

### What each plan covers

The Free plan runs `deploy.yml`, `rotate-apple-secret.yml`, `checks.yml` and `pr-update.yml`, within a monthly quota of builds and updates. Paid plans add more builds and update users, and unlock:

- Pull request previews in the browser on [Expo Simulators](https://docs.expo.dev/eas/simulators/introduction/), with the Maestro tests running on the same build (`pr-preview.yml`)
- Scheduled workflows, so `rotate-apple-secret.yml` rotates the secret on its own
- More [Expo Observe](https://docs.expo.dev/eas/observe/introduction/) events: 500,000 a month instead of 100,000

See [Expo pricing](https://expo.dev/pricing) for the current plans.

## Run it locally

1. Set your bundle id and Apple team id in `app.json`:

   ```json
   "ios": { "bundleIdentifier": "com.yourcompany.myapp", "appleTeamId": "ABCDE12345" }
   ```

   Have Xcode signed in to that team. The app uses Sign in with Apple, so Expo CLI signs it even for the simulator.

2. Create your dev deployment. This writes `.env.local` with the Convex URLs, then keeps pushing `convex/` while you work:

   ```bash
   npx convex dev
   ```

3. In a second terminal, set the values the backend needs. The dev build's bundle id ends in `.dev`:

   ```bash
   npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   npx convex env set APP_BUNDLE_ID com.yourcompany.myapp.dev
   npx convex env set APPLE_TEAM_ID ABCDE12345
   ```

4. Build and run the app on the simulator:

   ```bash
   npm run ios
   ```

Until you set up Resend, sign-up verifies on its own and the flows that send email (codes, password reset, email change) are hidden.

### Your daily loop

1. `npm start` starts the dev server (`expo start`). Edit a screen and it reloads. Press `j` for [React Native DevTools](https://docs.expo.dev/debugging/tools/), or `Shift+M` and pick Open expo-sqlite to browse the app's local storage ([inspector](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/#browse-an-on-device-database)).
2. `npx expo install <package>` adds a package at the version SDK 58 expects. If it has native code, run `npm run ios` again to rebuild (`expo run:ios`). Add `-- --device` to build onto a plugged-in iPhone with [Developer Mode](https://docs.expo.dev/guides/ios-developer-mode/) on.
3. `npm run check` and `npx expo-doctor` before you push. `npm run check` typechecks the app and the Convex functions, lints and runs the tests. `npx expo install --fix` brings package versions back in line when doctor complains.
4. `git push` to `main`, and `deploy.yml` ships it.

Use the package scripts (`npm start`, `npm run ios`, `npm run prebuild`) for anything that reads the app config. They set `APP_VARIANT=development`, which gives the dev build its own name, scheme and bundle id so it can sit next to the store app. `npm run prebuild` regenerates the `ios` folder from `app.json` and the config plugins.

`npx expo command:ps --active` lists the Expo CLI commands running in this project, eg. a dev server you forgot about. [Expo Atlas](https://docs.expo.dev/guides/analyzing-bundles/) shows what makes the JavaScript bundle large.

### Good to know

- Expo CLI loads `.env.local` in development and production alike, so a local Release build still talks to your dev deployment. Store builds get their Convex URLs from Expo environment variables instead (see [Ship it](#ship-it) and the [environment variables guide](https://docs.expo.dev/guides/environment-variables/)).
- `npx eas-cli@latest env:pull` writes to `.env.local` by default and replaces it, so pass `--path` with another file name if you use it.
- The emails carry a link that opens the app on the right screen. Try one on the simulator with `npx uri-scheme open "my-appdev://linked?from=cli" --ios`. The dev build's scheme is your `slug` plus `dev`, or your `scheme` plus `dev` if you set one in `app.json`.
- `npm run drive` drives the development build on the booted simulator with [Maestro](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli): `npm run drive -- seed` creates a test account on your dev deployment, `npm run drive -- sign-in` signs it in, and `npm run drive -- open /settings --shot settings.png` opens a screen and saves a screenshot. The account's generated password stays in `.expo/drive.json`.
- `.claude/settings.json` turns on Expo's Claude Code plugin, which brings Expo Skills and the [Expo MCP Server](https://docs.expo.dev/mcp/). For other agents, see [Expo for AI agents](https://docs.expo.dev/agents/).

## Email with Resend

1. In [Resend](https://resend.com), verify a sending domain and create an API key with Sending access, limited to that domain. Resend suggests a subdomain such as `mail.yourdomain.com`.
2. Add a webhook that points to `<your Convex site URL>/resend-webhook`, with the events `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained` and `email.failed`. The site URL is `EXPO_PUBLIC_CONVEX_SITE_URL` in `.env.local`. Leave open and click tracking off: these are sign-in emails, and click tracking rewrites their links.
3. Set the values on Convex:

   ```bash
   npx convex env set RESEND_API_KEY re_...
   npx convex env set RESEND_WEBHOOK_SECRET whsec_...
   npx convex env set EMAIL_FROM "hello@mail.yourdomain.com"
   npx convex env set RESEND_TEST_MODE false
   npx convex env set REQUIRE_EMAIL_VERIFICATION true
   ```

Add `--prod` to each command to set the production deployment the same way.

## Sign in with Apple

1. Turn on Sign in with Apple for your App ID. `npx eas-cli@latest credentials:configure-build -p ios -e production` does it when it sets up signing (see [Ship it](#ship-it)).
2. Create a Sign in with Apple key under [Certificates, Identifiers & Profiles, Keys](https://developer.apple.com/account/resources/authkeys/list) and download the `.p8`. Keep it in `credentials/`, which git ignores.
3. Sign the client secret and set it on Convex. Locally, against your dev deployment:

   ```bash
   ROTATE_ENVIRONMENT=development APPLE_KEY_ID=<key id> APPLE_SIGN_IN_KEY=credentials/AuthKey_<key id>.p8 node scripts/rotate-apple-secret.mjs
   ```

   With Expo Workflows, `rotate-apple-secret.yml` does the same for either deployment. It reads `APPLE_KEY_ID`, the key file and a Convex deploy key from Expo environment variables:

   ```bash
   npx eas-cli@latest env:set --environment production --environment development --name APPLE_KEY_ID --value <key id> --visibility plaintext
   npx eas-cli@latest env:set --environment production --environment development --name APPLE_SIGN_IN_KEY --type file --value credentials/AuthKey_<key id>.p8 --visibility secret
   npx eas-cli@latest workflow:run .eas/workflows/rotate-apple-secret.yml -F environment=production
   ```

The client secret lasts 180 days, so run it again before then. On a paid plan, add a schedule under `on:` in `rotate-apple-secret.yml` and it rotates production on its own:

```yaml
  schedule:
    - cron: '0 9 1 */5 *'
```

## Ship it

1. Link the project to Expo. This writes `owner` and `extra.eas.projectId` to `app.json`:

   ```bash
   npx eas-cli@latest init
   ```

2. Set up signing for the store build. This also turns on the App ID capabilities:

   ```bash
   npx eas-cli@latest credentials:configure-build -p ios -e production
   ```

   The widget shares data with the app through the App Group `group.<your bundle id>`. When you sign in with your Apple ID here, EAS CLI creates the group and links it. With only an App Store Connect API key it can't, so create it under [Identifiers, App Groups](https://developer.apple.com/account/resources/identifiers/list/applicationGroup) and tick it on the app's identifier and on `<your bundle id>.ExpoWidgetsTarget`. A device dev build uses `<your bundle id>.dev` and its own group.

3. Give Expo a Team App Store Connect API key for TestFlight uploads. Run this and pick App Store Connect: Manage your API Key, then Set up your project to use an API Key for Expo Submit:

   ```bash
   npx eas-cli@latest credentials -p ios
   ```

   It has to be a Team key. An individual key can't manage certificates or back the App Store Connect connection.

4. Add the app's Apple ID to `eas.json`. Workflows submit without asking questions, so they need it ([how to find it](https://docs.expo.dev/submit/ios/)):

   ```json
   "submit": { "production": { "ios": { "ascAppId": "1234567890", "metadataPath": "./store.config.json" } } }
   ```

   The app needs a record in App Store Connect first. After your first store build, `npx eas-cli@latest submit -p ios --latest` creates it when you sign in with your Apple ID. Or create it in [App Store Connect](https://appstoreconnect.apple.com/apps) (Apps, the plus button, New App) with your store bundle id. The Apple ID is listed under App Information.

5. Create the production Convex deployment, and set the values from [Run it locally](#run-it-locally) and [Email with Resend](#email-with-resend) on it with `--prod`. Use the store bundle id, without `.dev`:

   ```bash
   npx convex deploy
   npx convex env set --prod BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   ```

6. Give Expo what the builds and workflows read. Builds need the Convex URLs: production points at the production deployment, development and preview at the dev deployment. Workflows need a deploy key for each deployment:

   ```bash
   npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_CONVEX_URL --value https://<prod>.convex.cloud --visibility plaintext
   npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_CONVEX_SITE_URL --value https://<prod>.convex.site --visibility plaintext
   npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_CONVEX_URL --value https://<dev>.convex.cloud --visibility plaintext
   npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_CONVEX_SITE_URL --value https://<dev>.convex.site --visibility plaintext
   npx eas-cli@latest env:set --environment production --name CONVEX_DEPLOY_KEY --value "$(npx convex deployment token create expo-workflows --prod)" --visibility secret
   npx eas-cli@latest env:set --environment development --name CONVEX_DEPLOY_KEY --value "$(npx convex deployment token create expo-workflows --deployment dev)" --visibility secret
   ```

   You can also create the deploy keys in the Convex dashboard under Settings, General.

7. Deploy:

   ```bash
   git push
   npx eas-cli@latest workflow:run .eas/workflows/deploy.yml --ref main
   ```

   With `--ref`, the run builds the commit on GitHub instead of uploading the files on your machine, so uncommitted changes never ship.

### After the first deploy

- To deploy on every push to `main`, [connect the GitHub repository](https://docs.expo.dev/eas/workflows/get-started/#automate-workflows-with-github-events) in the project settings. Put `[eas skip]` in a commit message to push without deploying.
- If a job fails for a passing reason, re-run the workflow from its failed jobs on the dashboard. It reuses the jobs that succeeded ([manage workflow runs](https://docs.expo.dev/eas/workflows/manage-workflow-runs/)).
- To debug a failing job on its worker, start the run with `--ssh` (experimental): `npx eas-cli@latest workflow:run .eas/workflows/<file> --ref <branch> --ssh` ([debug with SSH](https://docs.expo.dev/eas/workflows/debug-with-ssh/)).
- For a new App Store version, bump `version` in `app.json` (eg. 1.0.0 to 1.1.0). Expo raises the build number on its own, but the version doesn't change the fingerprint, so a push publishes it as an update. Start the store build yourself with `npx eas-cli@latest build -p ios -e production --auto-submit` ([app versions](https://docs.expo.dev/build-reference/app-versions/)).
- If an update goes wrong, `npx eas-cli@latest update:rollback` sends builds back to an earlier update or to the one in the build ([rollbacks](https://docs.expo.dev/eas-update/rollbacks/)).
- To keep production changes to Release Managers, run `npx eas-cli@latest channel:protect production` and turn on Protect production environment variables in your account. Runs started by GitHub act as the GitHub App robot, so give it the Release Manager role too or push deploys can't publish ([protected resources](https://docs.expo.dev/eas/protected-resources/)).

## Workflows

| File | What it does | Starts on | Needs |
| --- | --- | --- | --- |
| `deploy.yml` | Deploys Convex, then builds and uploads to TestFlight when native code changed, or publishes an update when it didn't, and emails you if a job fails | push to `main`, or by hand | GitHub for push |
| `rotate-apple-secret.yml` | Signs the Sign in with Apple client secret and sets it on Convex | by hand | a paid plan to schedule it |

Run one by hand with `npx eas-cli@latest workflow:run .eas/workflows/<file>`. After an edit, check it with `npx eas-cli@latest workflow:validate .eas/workflows/<file>`. The [workflow docs](https://docs.expo.dev/eas/workflows/introduction/) cover everything else.

### Optional workflows

These live in the vexpo repo, not in your app. Each one starts on its own once its connection is set up, and some use paid features, so add only the ones you want. Builds bill per build and other jobs per minute, so these build only when the native code changed and skip drafts and Markdown-only changes ([pricing](https://expo.dev/pricing)).

| File | What it does | Starts on | Needs |
| --- | --- | --- | --- |
| `checks.yml` | Typechecks the app and the Convex functions, lints the project and runs the tests | pull requests to `main` | GitHub |
| `pr-update.yml` | Publishes each pull request as an update and comments a QR code that opens it in your development build, and deletes the update branch with the Git branch | pull requests to `main` | GitHub, a development build |
| `pr-preview.yml` | Comments a link that opens the pull request in the browser on Expo Simulators, and runs the Maestro tests in `.maestro/` on the same build | the `preview` label on a pull request | GitHub, a paid plan |
| `development-builds.yml` | Builds the development client for the simulator and for devices, and with `-F register_device=true` enrolls a new iPhone first | by hand | |
| `testflight-feedback.yml` | Prints each TestFlight screenshot or crash report | TestFlight feedback | the App Store Connect connection |
| `app-review.yml` | Emails you an App Review result for a version, or a build upload that failed | App Store Connect | the App Store Connect connection |
| `observe-new-error.yml` | Shows each new fatal production error with its stack trace and waits for a review | Expo Observe | GitHub |

Copy one into the app, replacing `<file>`:

```bash
curl -fsSL --create-dirs -o .eas/workflows/<file> https://raw.githubusercontent.com/ramonclaudio/vexpo/main/workflows/<file>
```

Connect the App Store Connect app with `npx eas-cli@latest integrations:asc:connect`, or in the project settings under General, Connections.

To have a coding agent test each pull request, reproduce bug reports or work on issues, see Expo's [agentic workflows](https://docs.expo.dev/agentic-workflows/introduction/) and [Agent Sessions](https://docs.expo.dev/preview/agent-sessions/introduction/) (private beta; ask Expo support for access). They build on `pr-preview.yml`, `testflight-feedback.yml` and `observe-new-error.yml`.

## Account security

Four of these work as soon as the app runs. App Attest is off until you turn it on.

- **Breached passwords.** Sign-up, change password and reset password refuse a password found in a data breach. The check sends the first 5 characters of the password's SHA-1 hash to [Have I Been Pwned](https://haveibeenpwned.com/API/v3#PwnedPasswords), never the password. When that service is down, those three stop until it's back. Remove `haveIBeenPwned` from `convex/auth.ts` to turn it off.
- **Last sign-in.** The sign-in screen says how you signed in last time on this phone.
- **Two-factor.** Accounts with a password can turn it on from Profile, with an authenticator app and backup codes. It applies to password sign-in. Email codes, Apple and passkeys sign in without a second step.
- **Passkeys.** The backend offers them when its URL is `https` and `APPLE_TEAM_ID` and `APP_BUNDLE_ID` are set. A passkey belongs to your Convex site's domain, so pick a custom domain before you launch: passkeys made on the old one stop working when it changes. On an iPhone with a development build, turn on Settings, Developer, Associated Domains Development.

### App Attest

[App Attest](https://docs.expo.dev/versions/v58.0.0/sdk/app-integrity/) lets the backend refuse sign-in, sign-up and email code requests that don't come from your app on a real Apple device:

```bash
npx convex env set APP_ATTEST production --prod
```

TestFlight and App Store builds use `production`. For a development build on an iPhone, set `development` on your dev deployment. The simulator doesn't support App Attest, so it can't sign in while this is on. Versions of your app from before you added it can't sign in either, so turn it on after people have updated.

## App Store

`app-store/README.md` lists the App Store Connect settings to make once.

Store text, review details and age rating live in `store.config.json`. Copy it from `store.config.example.json`, then use `npx eas-cli@latest metadata:pull` and `npx eas-cli@latest metadata:push` ([Expo Metadata](https://docs.expo.dev/eas/metadata/), in beta). `metadata:push` works only after a build has been uploaded and processed.

## Notes

- The template ships its own `AGENTS.md` and `.claude/settings.json`, and `create-expo-app` keeps them instead of generating its own. The `vexpo` section of `AGENTS.md` tells coding agents how this app differs from a default Expo app.
- Store builds upload their debug symbols to Expo Observe (`ios.uploadDebugSymbols` in `eas.json`), so native crashes show function names, files and lines. The dSYM zip also stays a build artifact you can download.
- Expo Observe includes 100,000 events a month on the Free plan and 500,000 on paid plans, then bills by usage ([pricing](https://expo.dev/pricing)).
- The runtime version is a fingerprint of the native project. When a build and an update don't line up, `npx eas-cli@latest fingerprint:compare` shows which part of the project changed.

### Fingerprint config

`fingerprint.config.js` is Expo's `balanced` preset plus `ExpoConfigExtraSection`, so editing `extra` in `app.json`, like the support links, doesn't cut existing builds off from updates. A config's `sourceSkips` replaces the preset rather than adding to it, which is why the file repeats the preset's skips. Compare them with the `balanced` preset in `@expo/fingerprint` when you upgrade the SDK.

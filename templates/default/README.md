# vexpo

vexpo gives you a working iOS app to start from. It has screens, sign-in, a backend and email. When you are ready, it sends your app to TestFlight.

## What you get

| Part | Made with |
| --- | --- |
| Native SwiftUI screens | [Expo UI](https://docs.expo.dev/versions/v58.0.0/sdk/ui/swift-ui/) |
| Tabs | [Expo Router native tabs](https://docs.expo.dev/router/advanced/native-tabs/) |
| Liquid Glass | [`expo-glass-effect`](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/) |
| A widget for the Home Screen and Lock Screen | [`expo-widgets`](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/) |
| A database and server code | [Convex](https://convex.dev) |
| Sign-in with a password, email code, passkey, Apple or guest account | [Better Auth](https://better-auth.com) |
| Email | [Resend](https://resend.com) |
| Builds and releases | [Expo Workflows](https://docs.expo.dev/eas/workflows/introduction/) |
| App changes without App Store review | [Expo Update](https://docs.expo.dev/eas-update/introduction/) |
| Speed, error and crash reports | [Expo Observe](https://docs.expo.dev/eas/observe/introduction/) |

## What you need

- A Mac with Xcode 26.4 or newer
- Node 22 (22.13 or newer), Node 24 (24.3 or newer), or Node 26 or newer
- An Apple Developer account
- A [Convex](https://convex.dev) account
- An [Expo](https://expo.dev) account, when you send the app to TestFlight
- A [Resend](https://resend.com) account, when you want to send email

## Quick start

1. Create the app:

   ```bash
   npx create-expo-app my-app --template @ramonclaudio/vexpo
   cd my-app
   ```

2. Open `app.json`. Add your bundle ID and team ID inside `expo`:

   ```json
   "ios": { "bundleIdentifier": "com.yourcompany.myapp", "appleTeamId": "ABCDE12345" }
   ```

   The bundle ID is a name that only your app has. To find your team ID, sign in to your [Apple Developer account](https://developer.apple.com/account) and click **Membership details**.

3. Open Xcode and sign in to the same team. Xcode needs this to build the app, even for the simulator.

4. Start the backend. Keep this terminal open:

   ```bash
   npx convex dev
   ```

   The first time, choose **Login or create an account**. Then create a new project. This makes your dev backend, which only you use.

5. Open a second terminal. Give the backend its settings:

   ```bash
   npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   npx convex env set APP_BUNDLE_ID com.yourcompany.myapp.dev
   npx convex env set APPLE_TEAM_ID ABCDE12345
   ```

   Use your own IDs. Keep `.dev` at the end of the bundle ID.

6. Run the app:

   ```bash
   npm run ios
   ```

The simulator opens the app on the sign-in screen. You can create an account now.

The app cannot send email yet. New accounts work without an email check. The app hides email codes, password reset and email change until you set up [email](#email-with-resend).

**Next:** [change the app](#work-on-your-app), [set up email](#email-with-resend) or [send it to TestFlight](#ship-it).

## Work on your app

Run `npm start`. Then edit a file in `src/`, and the app changes on the simulator. Keep `npx convex dev` open when you edit files in `convex/`.

| To do this | Run this |
| --- | --- |
| Start the app again | `npm start` |
| Add a package | `npx expo install <package>` |
| Build the app again after you add native code | `npm run ios` |
| Run the app on your iPhone | `npm run ios -- --device` |
| Check your code before you push | `npm run check` |
| Check your packages | `npx expo-doctor` |
| Correct the package versions | `npx expo install --fix` |
| Find a server that you forgot to stop | `npx expo command:ps --active` |

To use your iPhone, connect it with a cable and turn on [Developer Mode](https://docs.expo.dev/guides/ios-developer-mode/).

Use `npm start` and `npm run ios`, not `npx expo start` and `npx expo run:ios`. The npm commands give your test app its own name and bundle ID. You can then keep it next to the App Store app.

### See the app from the terminal

These commands use [Maestro](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli) to control the app. Keep `npm start` and the simulator open:

```bash
npm run drive -- seed
npm run drive -- sign-in
npm run drive -- open /settings --shot settings.png
```

The first command creates a test account. The second one signs in. The third one opens a screen and saves a picture of it.

### Use a coding agent

For Claude Code, add Expo's plugin:

```bash
claude plugin install expo@claude-plugins-official --scope project
```

For other agents, see [Expo for AI agents](https://docs.expo.dev/agents/).

## Email with Resend

1. In [Resend](https://resend.com), add your domain and verify it. Use a subdomain, for example `mail.yourdomain.com`.
2. Create an API key. Give it **Sending access** for that domain only.
3. Add a webhook. Resend uses it to tell your backend what happened to each email.
   - For the URL, use your Convex site URL and add `/resend-webhook`. The site URL is `EXPO_PUBLIC_CONVEX_SITE_URL` in `.env.local`.
   - Select these events: `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained` and `email.failed`.
4. Keep open tracking and click tracking off. Click tracking changes the links in your emails.
5. Give the settings to your backend:

   ```bash
   npx convex env set RESEND_API_KEY re_...
   npx convex env set RESEND_WEBHOOK_SECRET whsec_...
   npx convex env set EMAIL_FROM "hello@mail.yourdomain.com"
   npx convex env set RESEND_TEST_MODE false
   npx convex env set REQUIRE_EMAIL_VERIFICATION true
   ```

Your production backend has a different site URL, so add a second webhook for it. Then run the same commands with `--prod`.

## Sign in with Apple

1. Do steps 1 and 2 of [Ship it](#ship-it). They turn on Sign in with Apple for your app.
2. Open [Keys](https://developer.apple.com/account/resources/authkeys/list) in your Apple Developer account. Create a key for Sign in with Apple.
3. Download the `.p8` file and put it in `credentials/`. Git ignores this folder.
4. Run this command. Replace `<key id>` with the ID in the file name:

   ```bash
   ROTATE_ENVIRONMENT=development APPLE_KEY_ID=<key id> APPLE_SIGN_IN_KEY=credentials/AuthKey_<key id>.p8 node scripts/rotate-apple-secret.mjs
   ```

This makes a secret for your dev backend. **The secret stops after 180 days.** Run the command again before then.

### Sign in with Apple in production

Do all the steps from 1 to 6 of [Ship it](#ship-it) first. Then give Expo your key and start the workflow:

```bash
npx eas-cli@latest env:set --environment production --environment development --name APPLE_KEY_ID --value <key id> --visibility plaintext
npx eas-cli@latest env:set --environment production --environment development --name APPLE_SIGN_IN_KEY --type file --value credentials/AuthKey_<key id>.p8 --visibility secret
npx eas-cli@latest workflow:run .eas/workflows/rotate-apple-secret.yml -F environment=production
```

On a paid Expo plan, Expo can do this on a schedule. Add these lines under `on:` in `rotate-apple-secret.yml`:

```yaml
  schedule:
    - cron: '0 9 1 */5 *'
```

## Ship it

You do steps 1 to 6 one time. After that, you only do step 7.

1. Connect the project to Expo:

   ```bash
   npx eas-cli@latest init
   ```

2. Let Expo sign your app. Sign in with your Apple ID when it asks:

   ```bash
   npx eas-cli@latest credentials:configure-build -p ios -e production
   ```

   This also turns on Sign in with Apple and lets the widget share data with the app. If you use an API key and not your Apple ID, you must [create the App Group yourself](#create-the-app-group-yourself).

3. Give Expo a key that can upload your app:

   ```bash
   npx eas-cli@latest credentials -p ios
   ```

   Choose **App Store Connect: Manage your API Key**. Then choose **Set up your project to use an API Key for Expo Submit**. Use a Team key. An individual key does not work.

4. Create the app in [App Store Connect](https://appstoreconnect.apple.com/apps). Click the plus button, then **New App**, and use your bundle ID without `.dev`. Copy the Apple ID from **App Information** into `eas.json`:

   ```json
   "submit": { "production": { "ios": { "ascAppId": "1234567890", "metadataPath": "./store.config.json" } } }
   ```

5. Create your production backend. This is the one that your users use:

   ```bash
   npx convex deploy
   npx convex env set --prod BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   npx convex env set --prod APP_BUNDLE_ID com.yourcompany.myapp
   npx convex env set --prod APPLE_TEAM_ID ABCDE12345
   ```

   Do not add `.dev` to the bundle ID here. For email, also do the last step of [Email with Resend](#email-with-resend).

6. Tell Expo where your backends are. Replace `<prod>` and `<dev>` with the names in your Convex URLs:

   ```bash
   npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_CONVEX_URL --value https://<prod>.convex.cloud --visibility plaintext
   npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_CONVEX_SITE_URL --value https://<prod>.convex.site --visibility plaintext
   npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_CONVEX_URL --value https://<dev>.convex.cloud --visibility plaintext
   npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_CONVEX_SITE_URL --value https://<dev>.convex.site --visibility plaintext
   npx eas-cli@latest env:set --environment production --name CONVEX_DEPLOY_KEY --value "$(npx convex deployment token create expo-workflows --prod)" --visibility secret
   npx eas-cli@latest env:set --environment development --name CONVEX_DEPLOY_KEY --value "$(npx convex deployment token create expo-workflows --deployment dev)" --visibility secret
   ```

7. Push your code to GitHub, then deploy:

   ```bash
   git push
   npx eas-cli@latest workflow:run .eas/workflows/deploy.yml --ref main
   ```

### What a deploy does

1. Expo deploys your backend.
2. Expo compares the native part of your app with your last builds.
   - If it changed, Expo builds the app and uploads it to TestFlight.
   - If it did not change, Expo sends an update. The app downloads it the next time it opens.
3. If a step fails, Expo sends you an email.

To deploy each time you push to `main`, [connect your GitHub repository](https://docs.expo.dev/eas/workflows/get-started/#automate-workflows-with-github-events). To push without a deploy, put `[eas skip]` in the commit message.

If your project belongs to an Expo organization, put your username in `usernames` in `deploy.yml`. If you do not, you do not get the email. Do the same in `app-review.yml` if you add it.

### After your first deploy

| To do this | Do this |
| --- | --- |
| Release a new App Store version | Change `version` in `app.json`. Then run `npx eas-cli@latest build -p ios -e production --auto-submit`. |
| Undo a bad update | Run `npx eas-cli@latest update:rollback` ([how it works](https://docs.expo.dev/eas-update/rollbacks/)). |
| Try a failed deploy again | Open the run on expo.dev and [start the failed jobs again](https://docs.expo.dev/eas/workflows/manage-workflow-runs/). |
| Find out why a job fails | Add `--ssh` to `workflow:run` to [open a terminal in the job](https://docs.expo.dev/eas/workflows/debug-with-ssh/). |
| Find out why Expo made a new build | Run `npx eas-cli@latest fingerprint:compare`. |
| Control who can change production | [Protect the `production` channel](https://docs.expo.dev/eas/protected-resources/). If you deploy from GitHub, give Expo's GitHub App the Release Manager role. |

Always start a new App Store version yourself. If you only change `version` and push, Expo sends an update and not a new build.

### Create the App Group yourself

Do this only if you did not sign in with your Apple ID in step 2.

1. Create the group `group.<your bundle id>` in [App Groups](https://developer.apple.com/account/resources/identifiers/list/applicationGroup).
2. Turn it on for your app's identifier.
3. Turn it on for `<your bundle id>.ExpoWidgetsTarget`.

## More workflows

A workflow is a list of steps that Expo runs for you. Your app has two: `deploy.yml` and `rotate-apple-secret.yml`. You can add more:

| File | What it does | When it starts | What it needs |
| --- | --- | --- | --- |
| `checks.yml` | Checks your code and runs the tests | Pull request | GitHub |
| `pr-update.yml` | Adds a QR code that opens the pull request in your test app | Pull request | GitHub, a development build |
| `pr-preview.yml` | Adds a link that opens the pull request in a browser, and runs the Maestro tests | `preview` label | GitHub, a paid plan |
| `development-builds.yml` | Builds the test app for the simulator and for iPhones | You start it | |
| `testflight-feedback.yml` | Shows feedback and crashes from TestFlight | New feedback | App Store Connect |
| `app-review.yml` | Emails you the result of App Review | Apple answers | App Store Connect |
| `observe-new-error.yml` | Shows each new error that stops the app | New error | GitHub |

To add one, replace `<file>` with its name:

```bash
curl -fsSL --create-dirs -o .eas/workflows/<file> https://raw.githubusercontent.com/ramonclaudio/vexpo/main/workflows/<file>
```

To connect App Store Connect, run `npx eas-cli@latest integrations:asc:connect`.

To start a workflow yourself, run `npx eas-cli@latest workflow:run .eas/workflows/<file>`.

Expo's Free plan has a monthly limit for builds and updates. Paid plans have higher limits, schedules and browser previews. See [Expo pricing](https://expo.dev/pricing).

## Account security

- **Leaked passwords.** The app refuses a password that was in a data leak. It asks [Have I Been Pwned](https://haveibeenpwned.com/API/v3#PwnedPasswords), but never sends the password. If that service is down, people cannot sign up, change a password or reset one. To turn this off, remove `haveIBeenPwned` from `convex/auth.ts`.
- **Two-factor.** People with a password can turn this on in Profile. After the password, the app asks for a code from an authenticator app. It also gives them backup codes. Email codes, Apple and passkeys do not need this second code.
- **Passkeys.** A passkey works only with the domain that made it. If you want your own domain for Convex, set it up before you launch. If you change it later, the old passkeys stop working.

To test passkeys with a development build on an iPhone, open Settings, then Developer. Turn on **Associated Domains Development**.

## App Store

Read [`app-store/README.md`](app-store/README.md) for the settings that you make one time.

Keep your App Store text in `store.config.json`. Copy `store.config.example.json` to start. After Apple processes your first build, send the text:

```bash
npx eas-cli@latest metadata:push
```

## Good to know

- A Release build on your Mac uses your dev backend. Builds from Expo use the URLs from step 6 of [Ship it](#ship-it).
- `npx eas-cli@latest env:pull` replaces your `.env.local`. Add `--path <other file>` to keep it.
- To open a screen from a link, run `npx uri-scheme open "my-appdev://settings" --ios`. Replace `my-app` with the `slug` in `app.json`.
- To run the Maestro tests, first make a Release build with `npx expo run:ios --configuration Release`. Then run `maestro test -e MAESTRO_APP_ID=<bundle id> .maestro`.
- When you change to a new Expo SDK, compare `fingerprint.config.js` with the `balanced` preset in `@expo/fingerprint`. The file is a copy of that preset plus `ExpoConfigExtraSection`.

vexpo is an independent project. Expo does not make, maintain or endorse it.

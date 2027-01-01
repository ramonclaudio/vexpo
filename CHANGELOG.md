# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Pre-1.0, the minor version bumps for breaking changes and the patch for everything else.

## [Unreleased]

## [0.10.0] - 2027-01-01

The template is on Expo SDK 59, which is still a beta, and React Native 0.89. It runs on Android and iPad now too, and it has the new vexpo logo. The native code changed, so you need a new build.

### Updating from 0.8.2

1. Copy the `patches` folder, and the `scripts`, `dependencies`, `devDependencies` and `expo` sections from the template's `package.json`. Run `npm install`, then add any packages of your own back with `npx expo install`, so you get the versions for SDK 59.
2. Take `.dev` off the bundle ID on your dev backend with `npx convex env set APP_BUNDLE_ID com.yourcompany.myapp`, and delete the old **(Dev)** app from your phone and simulator. If you set up Sign in with Apple there, run `scripts/rotate-apple-secret.mjs` again too.
3. Bring over the `convex`, `src`, `tests`, `scripts`, `.maestro` and `.eas/workflows` folders, `tsconfig.json`, `eas.json`, `eslint.config.js`, the `assets/tab-icons` folder and `assets/notification-icon.png`, keeping your own changes.
4. Bring over `app.config.ts`, `metro.config.js` and `react-native.config.js` the same way, and add `"useCocoaPods": false` to `ios` in `app.json`. Then run `npx expo prebuild --clean` so the `ios` folder gets made again without CocoaPods. If you don't want your app on iPad, leave out `supportsTablet`. If you don't want it on Android, leave `android` out of `platforms`. If you do, copy the three `adaptive-icon` files from `assets` and add your `android.package` to `app.json`, and add `/android/`, `*.jks` and `*.keystore` to `.gitignore`.
5. If you added your own `Stack.Protected` screens, give them a `redirectTo`. Without one, opening a screen the person can't see yet does nothing on SDK 59.
6. Check Expo's [SDK 59 post](https://expo.dev/changelog/sdk-59-beta) for breaking changes in anything else you added yourself.
7. Deploy Convex, then ship a new build before you publish updates.

### Added

- The app runs on Android. The screens come from the same code as the iPhone ones, and they're Jetpack Compose there instead of SwiftUI. It has its own icon, the widget, links, passkeys and tests, and `npm run android` starts it. Sign in with Apple only shows on iPhone and iPad, and the widget is always dark on Android.
- `deploy.yml` can send the app to Google Play too. It leaves Android alone until you add it to `submit.production` in `eas.json`, and the README has the steps. `pr-update.yml`, `development-builds.yml` and `observe-new-error.yml` cover Android now too.
- Android release builds leave out resources the app doesn't use, and React Native's own GIF and WebP support, because every picture goes through `expo-image`. If you show those with the `Image` from `react-native`, set `gifEnabled` and `webpEnabled` to `true` in `app.config.ts`.
- The app runs on iPad, upright or sideways. The tabs move to the top or into a sidebar, the content stays at a comfortable width, and Sessions calls the device an iPad. You'll need iPad screenshots for the App Store.
- There's a `website` folder with a support page, a privacy policy and a page for deleting your account, and Expo Hosting puts them online with one command. The stores ask for all three. The Privacy screen links to your policy once you add `support.privacyUrl` to `app.json`, and `workflows/website.yml` updates the pages when you push.
- Push notifications, with an alert when your account signs in on another device. It's off until you add your Apple and Firebase keys and set `PUSH_NOTIFICATIONS` on your backend, and then each person turns it on in Preferences. The README has the steps.
- `npx convex run admin:deleteAccount` deletes an account by its email, for when someone writes to you because they can't get into the app. It works like the button in Settings, so they still get 30 days to change their mind.
- Tapping the widget as a guest opens sign-up.
- The README has a walkthrough for building your first feature, with a table, server code and a screen. It also says what Expo, Convex, Better Auth, Resend and Expo Services each do, and what to swap out to make the app yours.
- Expo Observe reports it when the app freezes, and a photo that fails to upload says which step went wrong. It doesn't report update checks that couldn't reach the server. It also tells you how long Profile, Sessions and Passkeys take to be ready, so you can see which screen is slow.
- `eas.json` uploads what Observe needs to show readable names for Android crashes, the same as it does for iPhone. That needs EAS CLI 28.3.0 or newer.

### Changed

- **Breaking:** the template moved to Expo SDK 59 and React Native 0.89. It still needs Xcode 26.4 or newer.
- **Breaking:** your app has one name and one ID now, and `npm start`, `npm run ios` and `npm run android` are Expo's normal commands. There used to be a separate dev version with `.dev` at the end of its ID, so running `npx expo` yourself gave you a different app. The one you run from your Mac now replaces the store version on your phone, and the README links to Expo's guide if you want to keep both. `npm run prebuild` is `npx expo prebuild` now.
- **Breaking:** Reanimated, Gesture Handler, `expo-blur` and `zod` are gone, because nothing in the template needs them anymore. The JavaScript is about a third smaller on iPhone than it was in 0.8.2. Reanimated is still in `devDependencies`, but it isn't in your app. One of Expo Router's packages asks for it, and without that line npm picks a version that doesn't fit SDK 59 and `npm install` stops working. If you use one of them in your own code, add it with `npx expo install` and it works like before. For Gesture Handler, wrap your app in `GestureHandlerRootView` again too.
- **Breaking:** `getEnabledProviders` returns `passkeys` as `{ ios, android }` instead of `true` or `false`, because each one needs its own settings. If you use it in your own code, check the one you need. It has `push` now too.
- **Breaking:** Help shows the email button once, and `support.issuesUrl` in `app.json` is the only link it uses. If you only filled in `githubUrl`, move it to `issuesUrl`.
- The screens use Expo UI's universal components, which are the ones that work on both iPhone and Android. They look the same as before on iPhone, except Home has a slightly wider side margin so it lines up with the other screens. Anything that still needs different code on each one is in `src/components/ui`, with the Android version in a file that ends in `.android.tsx`.
- The offline and update banners are made with Expo UI now, with Liquid Glass on iPhone and iPad and a Material surface on Android, and so is the back button on Android in the intro and on the screens where you type a code.
- The rules for the sign-in and profile forms moved from `src/lib/schemas.ts` to `src/lib/validation.ts`. They check the same things and show the same messages, without `zod`.
- The tabs on Android use the images in `assets/tab-icons`. If you added your own tab, add a picture for it there too.
- When you copy your two-factor setup key or backup codes, they're gone from the iPhone's clipboard after 5 minutes, and Android hides them in its preview.
- The Privacy screen says that Share Diagnostics covers how you use the app too, because Observe sends which screens you open.
- `fingerprint.config.js` uses Expo's own defaults instead of a copy of them, so you don't have to compare it when you move to a new SDK. It gives the same result, so this one doesn't change your runtime version.
- The download banner is easier to read on iPhone. Its text used to look faded because it was a disabled button.
- iOS builds with Swift Package Manager instead of CocoaPods, the same as new Expo apps on SDK 59. If you need CocoaPods, set `useCocoaPods` to `true` in `app.json`.
- `expo-widgets` is pinned to 59.0.6 with a patch, because the widget doesn't build without CocoaPods yet. It needs compiled files that `@expo/ui` 59.0.6 doesn't come with, so the patch builds `@expo/ui` from source instead.
- `expo-observe` is pinned to 59.0.5 with a patch that fixes two things. That version doesn't compile with Xcode 27.3, and the fix for that is from [expo#56102](https://github.com/expo/expo/pull/56102). It also crashes the app when it opens on Android before you've connected it to Expo, and that pull request doesn't fix it, so keep the patch until both are fixed. The Android fix is also why `package.json` builds that package from source on Android.
- The template doesn't come with its own `AGENTS.md` and `.claude/settings.json` anymore. Expo adds its own when you create an app, so you get the ones they keep up to date.
- `convex/auth.ts` gets the user's type from `schema.doc()`. `doc` from `convex-helpers` is deprecated.
- The screens that hide your details in the app switcher use React Native's new `useAppState` hook.
- The icon, the splash screen and the logo in the app are the new vexpo ones.
- When something is wrong on sign-up, the error shows right above the button. It used to be above the first field, so on a small phone it could end up off the screen.
- The intro has two more screens, one for Convex and one for accounts and email.
- Preferences doesn't have its own Reduce Motion setting anymore, because the phone already has one and the app follows it.
- `expo-asset` and `expo-status-bar` aren't in `package.json` anymore, because the template doesn't use them itself. If your own code does, keep them.
- The developer menu and its floating button don't show up on their own anymore. Shake your phone or press Cmd+D in the simulator to open the menu.
- If the same build is already running, the deploy and development build workflows wait for it instead of starting another one.
- The privacy manifest in `app.config.ts` lists the reasons from the template's packages too, because Apple doesn't always read the ones inside packages.

### Fixed

- If you're signed in and open the app without a connection, it waits on the loading screen and opens once you're back online. It used to show the sign-in screen, like you had been signed out.
- After a link opens the app, reloading it or restarting for an update keeps you on the screen you're on. It used to open that link again.
- Apple's Use Strong Password sheet no longer comes up when you sign up, change your password or reset it. On Change password it came up after the first letter, jumped to the next box and lost what you were typing. iOS still offers to save your password when you sign in.
- If you roll back an update, the app notices when someone comes back to it and starts on the original version next time. It used to take one more restart.
- The sign-in Maestro test passes on a new app. It used to look for "Forgot password?", which only shows up after you set up email, so `pr-preview.yml` doesn't run the forgot password test until you add it.
- The `PRELOAD` error in the development log after the intro is gone.
- The button in emails that opens the app shows a short page when you use it on a computer or on a phone without the app. It used to be a 404.
- The tabs stay on screen when you unfold an iPhone Duo. Native tabs lose them when a tab has a page that scrolls, so there's a small workaround in the tabs layout until that's fixed.
- Observe counts the app as ready once your profile has loaded. It used to stop counting after 2 seconds, so a slow start looked fine.
- Home uses your name right after you sign in from a guest account. It kept saying "Hey, there" until the app restarted.
- If you create an account while you're using the app as a guest, you stay signed in. On some connections it could sign you out right after.
- `node-forge` isn't installed anymore. The version that came with 0.8.2 has a security alert.

## [0.8.2] - 2026-12-28

Two fixes for apps made from 0.8.1. You can add a field to the `users` table without breaking the profile screen, and the clock stays readable in every theme. Nothing here is breaking.

### Updating from 0.8.1

1. Bring over the whole `convex` folder and `src/app/_layout.tsx`, keeping your own changes.
2. If you import `AuthUser` from `convex/functions.ts`, import it from `convex/auth.ts` instead.
3. Deploy Convex, then publish an update. No packages or native code changed, so you don't need a new build.

### Fixed

- Adding a field to the `users` table no longer breaks the profile query. The query's return type now comes from the table, so you only add the field once.
- The clock and battery at the top of the screen stay readable when the app's theme is the opposite of the phone's. They followed the phone's setting, so they were black on dark or white on white in builds without the dev client. The cause is a bug in `react-native-screens` ([expo#55664](https://github.com/expo/expo/issues/55664)), so the root `Stack` sets the color itself until that's fixed.

### Changed

- Types that were written out by hand now come from the table, the validator or the library they describe.
- `convex/functions.ts` no longer exports `AuthUser`. Import it from `convex/auth.ts`.
- `@ramonclaudio/create-vexpo` is 0.8.2 too, so both packages share a version. Its code didn't change.

## [0.8.1] - 2026-12-27

New apps install again, and the app no longer closes after launch when you're signed in. Accounts get two-factor, passkeys and a check for leaked passwords. Nothing here is breaking.

### Updating from 0.8.0

1. Set the packages you have to the versions in the template's `package.json`. Add `@better-auth/passkey` and `expo-better-auth-passkey`, then run `npm install`.
2. Bring these over together, keeping your own changes:
   - the whole `convex` folder, `app.config.ts` and `eslint.config.js`
   - in `src/app`: `_layout.tsx`, `(app)/_layout.tsx`, `(app)/(tabs)/(search)/index.tsx`, `(app)/auth/sign-in.tsx`, `(app)/auth/sign-up.tsx`, and `index.tsx`, `passkeys.tsx` and `two-factor.tsx` in `(app)/profile`
   - in `src/lib`: `auth-client.ts`, `convex-auth.tsx`, `deep-link.ts`, `events.ts`, `otp-requests.ts`, `passkeys.ts` and `two-factor.ts`
   - in `src/components`: `auth/fields.tsx`, `auth/two-factor-challenge.tsx`, `profile/account-actions.tsx` and `ui/page.tsx`
   - `src/hooks/use-passkey-sign-in.ts`

   Then delete `src/app/(app)/linked.tsx`.
3. Make sure every deployment has a `BETTER_AUTH_SECRET`. Auth stops without one now (see Security).
4. Ship a new build before you publish updates. Passkeys add a native module, so the runtime version changed.

### Security

- Auth stops with "Missing required env var: BETTER_AUTH_SECRET" when a deployment has no secret. Better Auth fell back to its published default without a warning, so anyone could sign a verification link and get into an unverified account. If a deployment ran without one, set it with `npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"`, and again with `--prod`. This signs everyone out of that deployment.
- Convex session IDs come from `expo-crypto`. Convex fell back to `Math.random()`, because React Native has no `crypto.getRandomValues`.

### Fixed

- New apps install again. `expo-router` 58.1.2 needs `@expo/ui` 58.2.1 and the template only allowed 58.1, so `npm install` stopped with `ERESOLVE` while `create-expo-app` still said the project was ready.
- The app no longer closes a second or two after launch when you're signed in. It signed in to Convex twice while the saved session was being checked, and a Release build closed if the connection opened before the token arrived. The cause is a bug in Convex's client, [convex-js#197](https://github.com/convex/convex-js/issues/197).
- Sign-in limits count each network address separately. When Better Auth couldn't tell where requests came from, everyone shared one limit, so one person could use up the tries for all.
- Signing in works on a busy network. Session checks were capped at 60, and the count only started over after a minute without any. Once they ran out, a correct password was accepted but the app stayed on the sign-in screen. Session checks have no limit now.
- Changing your email a second time starts with an empty code field. It kept the previous code, and new digits were dropped until you deleted it.
- An email link no longer opens the code screen with an expired code filled in. The app treated a code as pending for 10 minutes, but codes last 5.
- The nightly cleanup of accounts that never verified catches up after a gap. It only looked at the last 8 days of sign-ups, so older ones could stay forever and keep their usernames.
- `development-builds.yml` finds existing builds. It took its fingerprint from the store variant, so it never matched one. `pr-preview.yml` tags repacked builds with the preview Observe environment.

### Added

- Two-factor sign-in for accounts with a password, with an authenticator app and backup codes, under Profile. Email codes, Apple and passkeys sign in without a second step. A guest who signs in to one of these accounts stays a guest until the code is right, and their bio and photo come along.
- Passkeys. Sign in with one, and add or remove them under Profile. The backend offers them when `APPLE_TEAM_ID` and `APP_BUNDLE_ID` are set. A passkey belongs to your Convex site's domain, so pick a custom domain before you launch. The Better Auth component moved into `convex/betterAuth` to add their table, and existing accounts stay.
- Sign-up, change password and reset password refuse a password found in a data breach, using Better Auth's Have I Been Pwned plugin. It sends the first 5 characters of the password's hash, never the password. When the service is down, those three stop until it's back.
- The sign-in screen says how you signed in last time on this phone.
- Verifying an email removes any two-factor and passkeys added by someone who signed up with it first, along with their password.
- `npm run check` typechecks the app and the Convex functions, lints the whole project and runs the tests. `checks.yml` runs it too.
- `npm run drive` lets you or an agent see a change on the booted simulator. `seed` creates a test account on your dev deployment, `sign-in` signs it in, and `open /settings --shot settings.png` opens a screen and saves a screenshot. It needs [Maestro](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli).
- `npm test` covers the account lifecycle, two-factor, passkeys, the sign-in limits, and what guests and accounts pending deletion can't change. It runs the real Convex functions and Better Auth in memory with random inputs, using `convex-test` and `fast-check`.

### Changed

- A launch asks the server for one Convex token at most, down from two or three. The app uses the one Better Auth already saved on the phone while it's still valid.
- The nightly cleanups delete accounts in batches. On a local Convex backend, 50 unverified accounts take 0.18 seconds instead of 8.1.
- The Convex functions use Better Auth's tables through typed helpers in `convex/authAdapter.ts`, so a misspelled field fails the typecheck.
- Lint covers `convex/`, `tests/` and `scripts/` too. It rejects `components.betterAuth.adapter` outside `convex/authAdapter.ts`, and `localStorage` outside `src/lib/storage.ts`. In the app it also rejects React Native's own views, `Redirect`, `font` in place of `useDynamicFont`, and icons without an accessibility modifier.
- `better-auth` and `@better-auth/expo` are on 1.7.32. `src/lib/auth-client.ts` declares the Convex plugin itself, because importing it breaks the production bundle from 1.7.31 on. The bundle is 6% smaller.
- `expo` is on 58.1.5 with the current SDK 58 packages, `convex` on 1.52.0, `convex-helpers` on 0.1.140 and `@convex-dev/rate-limiter` on 0.5.0.
- The READMEs use short sentences and plain words. The quick start now says which Convex option to choose, where the bundle ID goes in `app.json` and where to find your team ID.
- `AGENTS.md` is 8 lines, down from 58. Lint, the tests and the permissions in `.claude/settings.json` cover most of the rules it listed.
- The sign-in, sign-up, password, profile and security screens share one layout (`src/components/ui/page.tsx`) and one set of fields (`src/components/auth/fields.tsx`).
- The App Store checklist has Apple's January 12, 2027 deadline for the new age rating questions, the current screenshot sizes, and trader status as a required step.
- The theme's colors are typed as `ColorValue`. 0.7.0 said so, but a cast to `string` was left.
- `@ramonclaudio/create-vexpo` is 0.8.1 too, so both packages share a version. Its code didn't change.
- `package.json` blocks the install scripts of `esbuild` and `fsevents` through `allowScripts`, so npm 12 doesn't warn about them. Neither needs them.

### Removed

- The Linked screen, which listed the parameters of the last link you opened, and its `/linked` path.
- Copy Auth Session ID and Show Env in the developer menu. Reset App Data stays.
- The search field in Help. It searched seven questions.
- `.claude/settings.json` no longer turns on Expo's Claude Code plugin. To add it, run `claude plugin install expo@claude-plugins-official --scope project`.

## [0.8.0] - 2026-12-13

### Migrating from 0.7

Bring these over together, because the verify-email fix needs both the backend hook and the app sending the password: `convex/claimProof.ts`, `convex/auth.ts`, `convex/constants.ts`, `src/lib/claim-password.ts`, `src/components/auth/otp-verification.tsx`, `src/app/(app)/auth/sign-in.tsx` and `src/app/(app)/auth/sign-up.tsx`. If your code calls `rateLimitWithThrow`, call `rateLimiter.limit(ctx, name, { key, throws: true })`. `PASSWORD_MAX_LENGTH` moved from `src/lib/schemas.ts` to `convex/constants.ts`.

### Changes

- `@ramonclaudio/create-vexpo` is back as a shortcut, so `npm create @ramonclaudio/vexpo my-app` works. It runs `create-expo-app` with `--template @ramonclaudio/vexpo`, passes your arguments through, and does nothing else.
- With email verification on, verifying an email no longer keeps a password set by someone else. The app sends the password you chose along with the code. If it matches the account's, nothing changes; if it differs, yours replaces it; if none is sent, such as when the link is opened after the app was closed, the account is verified with no password and you set one with Forgot password. Before, whoever signed up with your address first could still sign in with their password after you verified it, even inside the 5-minute hold from 0.7.0.
- Preferences are read from SQLite once and kept in memory. Every render of a screen that reads the theme, haptics, reduce-motion, onboarding or diagnostics setting ran a synchronous query before.
- Signing in keeps the sign-in screen up until your profile loads, then moves to the app, instead of swapping the whole navigator for a loading screen. The sign-in, sign-up and code screens stay disabled during that moment. On launch the splash screen now waits for the profile too, for up to 2 seconds.
- Sign-in by email code is limited to 3 tries a minute again. The `/sign-in/*` rule had raised it to 5.
- Coming back to the app doesn't start a second update check while one is running.
- The template has tests. `npm test` runs Vitest over `tests/`, covering the app gate, the storage cache and the verify-email password rule. The optional `checks.yml` workflow runs them too, and so does this repo's template check on Expo Workflows.
- The profile screen says when an account has no password and how to add one.
- The sign-in screen scrolls the password field above the keyboard. It sat behind the keyboard while the email field had focus.
- `@ramonclaudio/create-vexpo` is 0.8.0 too, so both packages share a version. Its code didn't change.
- The Expo packages are on their current SDK 58 versions, with `expo` on 58.1.3 and `expo-router` on 58.1.0, and `convex` is on 1.51.2. A new app passes `expo-doctor` again.
- The Change password button's query makes one lookup instead of building a Better Auth instance.
- Password length limits, the code expiry and the universal link paths each live once in `convex/constants.ts`. Adding a link path without a route for it is now a type error.
- **Breaking:** `rateLimitWithThrow` is gone; call `rateLimiter.limit(ctx, name, { key, throws: true })`. The `ipAddressHeaders` setting is gone too, since it only repeated Better Auth's default.

## [0.7.0] - 2026-12-09

### Migrating from 0.6

Run these in your app folder, in order. The **Breaking** entries below have the details, and the README has every command.

1. Remove `@ramonclaudio/vexpo` from `devDependencies`, along with any script that calls `vexpo`.
2. Move the app identity into `app.json`: `EXPO_PUBLIC_APP_BUNDLE_ID` becomes `expo.ios.bundleIdentifier`, `EXPO_PUBLIC_APPLE_TEAM_ID` becomes `expo.ios.appleTeamId` and `EXPO_PUBLIC_EXPO_OWNER` becomes `expo.owner`, and the `version` in `package.json` becomes `expo.version`. Delete those three keys from `.env.local`, and from each Expo environment with `npx eas-cli@latest env:delete <environment> --variable-name <name>`.
3. Bring over the template's code. It moved to Expo SDK 58, which needs Xcode 26.4 or newer, and the runtime version changes once, so ship a new build before publishing updates. Take `.eas/workflows/`, `scripts/rotate-apple-secret.mjs`, `eas.json`, the `package.json` scripts, `convex/env.ts`, and for Sign in with Apple token revocation `convex/apple.ts` and `src/hooks/use-apple-auth.ts`.
4. Set a new `BETTER_AUTH_SECRET` on every deployment with `npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"`, and again with `--prod`. This signs everyone out.
5. Re-sign Sign in with Apple so `APPLE_CLIENT_ID` is each deployment's bundle id, with `scripts/rotate-apple-secret.mjs` locally or the `rotate-apple-secret` workflow. You can then delete the `<bundle id>.signin` Services ID.
6. Create the Expo environment variables the workflows read: the Convex URLs for each environment, `CONVEX_DEPLOY_KEY`, `APPLE_KEY_ID` and the `APPLE_SIGN_IN_KEY` file.
7. Store a Team App Store Connect key on Expo with `npx eas-cli@latest credentials -p ios` (App Store Connect: Manage your API Key), and remove `ascApiKeyPath`, `ascApiKeyId` and `ascApiKeyIssuerId` from `eas.json`. Add the App Store Connect app's Apple ID as `ascAppId` in the `production` submit profile: the `testflight` job submits non-interactively, which needs it.
8. Delete `.setup-state.json` and `.env.prod`. Nothing reads them anymore.

### Changes

- **Breaking:** move the template to Expo SDK 58, React Native 0.88 and React 19.3. It builds with Xcode 26.4 or newer and generates the `SceneDelegate` iOS 27 requires. The runtime version changes once, so existing builds won't take updates published from this one; after that, bumping `version` no longer changes it.
- **Breaking:** the `vexpo` and `create-vexpo` CLIs are gone. vexpo is now a `create-expo-app` template: start a new app with `npx create-expo-app my-app --template @ramonclaudio/vexpo`, which names it, installs, and makes the first commit. The `@ramonclaudio/vexpo` package is the template from this version on, and `@ramonclaudio/create-vexpo` is retired. Everything the CLIs did is either an Expo, EAS or Convex command the README walks through, or an EAS workflow in the template.
- **Breaking:** shipping runs on Expo Workflows. The template ships two in `.eas/workflows/`. `deploy.yml` runs on each push to `main` that changes more than Markdown. It takes the fingerprint first, so a missing `ios.bundleIdentifier` or `ios.appleTeamId` stops the run before anything ships, then deploys Convex with the commit message, then builds and uploads to TestFlight when the fingerprint changed or publishes an update when it didn't, and emails the account owner if a job fails. `rotate-apple-secret.yml` signs the Sign in with Apple client secret with `scripts/rotate-apple-secret.mjs` and sets it on Convex. Seven optional workflows live in the repo's `workflows/` folder instead, because each starts on its own once its connection is set up and some use paid features. `checks.yml` typechecks and lints pull requests, `pr-update.yml` publishes each pull request as an update with a QR code for the development build, `pr-preview.yml` opens a pull request with the `preview` label on Expo Simulators and runs the Maestro flows in `.maestro/` on that build, `development-builds.yml` builds the development client and can register a new iPhone first, `app-review.yml` emails App Review results and failed uploads, `testflight-feedback.yml` prints TestFlight screenshots and crash reports, and `observe-new-error.yml` shows each new fatal production error with its stack trace. The README shows how to copy one in. `npm run eas:tf` and `npm run eas:update` are gone.
- The template's code and workflows carry no comments. The README has what the workflow headers used to explain, including the schedule for rotating the Apple client secret and the `usernames` setting for organization accounts.
- **Breaking:** the `eas.json` submit profile is `production`, the name `eas submit`, `eas metadata` and the `testflight` job use by default, instead of `testflight`. The build profiles name their Expo environment, and a `preview` simulator profile serves pull request previews. The submit profile no longer holds `ascApiKeyPath`, `ascApiKeyId` or `ascApiKeyIssuerId`: EAS uses the App Store Connect key stored with `eas credentials`.
- **Breaking:** the app identity lives in `app.json`, like any Expo app: `name`, `slug`, `scheme` if you set one (it defaults to the slug), `owner`, `ios.bundleIdentifier`, `ios.appleTeamId` and the Help screen's `extra.support` links. `app.config.ts` reads them from there instead of `EXPO_PUBLIC_APP_BUNDLE_ID`, `EXPO_PUBLIC_APPLE_TEAM_ID` and `EXPO_PUBLIC_EXPO_OWNER`, and `eas init` writes `owner` and the project id there.
- **Breaking:** drop the `metadata:pull` and `metadata:push` scripts. Run `npx eas-cli@latest metadata:pull` and `metadata:push` directly. The lint step the push script ran never stopped a push, because `eas metadata:lint` exits 0 when it finds errors.
- The repo checks every pull request and push to `main` on Expo Workflows (`.eas/workflows/template.yml` at the repo root). It packs the template, creates an app from the tarball with `create-expo-app`, and typechecks, lints and runs `expo-doctor` on that app.
- The repo has a GitHub Actions workflow (`.github/workflows/publish.yml`) for publishing to npm through npm's trusted publishing, which adds a provenance statement linking each version to the commit and run that built it. It isn't connected yet, so 0.7.0 itself was published by hand without provenance. npm only supports trusted publishing from GitHub Actions, GitLab and CircleCI, which is why this one step isn't on Expo Workflows.
- The template package is licensed 0BSD, like Expo's templates, and its README has no license section. `create-expo-app` removes a 0BSD license, so new apps start without one instead of with `"license": "MIT"`.
- The template ships `AGENTS.md` (Expo's, plus a vexpo section) and `.claude/settings.json`, which turns on Expo's Claude Code plugin and keeps agents out of `.env` files and keys. `create-expo-app` keeps both.
- Convex falls back to the app's scheme and name from `app.json` when `SITE_URL` or `APP_NAME` isn't set, so a new app's trusted origins and email sender name are right without editing `convex/env.ts`.
- The template's `app.json` carries no bundle id, team id, owner or project id. Set the first two before the first `npm run ios`, and `eas init` writes the rest.
- Development and preview builds report to Expo Observe as `development` and `preview`, set by `EXPO_PUBLIC_OBSERVE_ENVIRONMENT` in their `eas.json` profiles, so their errors don't count as production. Store builds keep Expo's default.
- `store.config.example.json` answers the age rating questions Apple added in 2025 (advertising, age assurance, messaging, parental controls, user-generated content, health and wellness, weapons, loot boxes), asks App Review to use the demo account with `demoRequired`, and drops the empty `privacyChoicesUrl`, which `metadata:push` sent to Apple as an empty string.
- Bump `convex` to 1.51.1, `convex-helpers` to 0.1.139, `@convex-dev/rate-limiter` to 0.4.3 and `@convex-dev/resend` to 0.2.10. Convex 1.48 fixed two CLI advisories, [GHSA-qw8j-4xj7-6f28](https://github.com/get-convex/convex-backend/security/advisories/GHSA-qw8j-4xj7-6f28) (high) and [GHSA-9mw5-7p28-rvv4](https://github.com/get-convex/convex-backend/security/advisories/GHSA-9mw5-7p28-rvv4).
- Bump `@types/react` to 19.3.3.
- Bump `better-auth` and `@better-auth/expo` to 1.7.30 and `@convex-dev/better-auth` to 0.13.1, and drop the cookie cache, which 0.13 turns off. 1.7.29 stops an email OTP resend from being replaced by the old code. 1.7.16 fixed a critical advisory in the `expo()` plugin ([GHSA-4wq4-2ppv-q3hg](https://github.com/better-auth/better-auth/security/advisories/GHSA-4wq4-2ppv-q3hg)). **Upgrading:** set a new `BETTER_AUTH_SECRET` on every deployment that ran 0.6.0 or earlier. Rotating signs everyone out.
- Configure expo-observe at startup. Router events drop the `email` and `otp` params, so a reset link doesn't send the address or code to Observe, the expo-image integration reports oversized images, and the Reanimated integration reports Reanimated errors.
- The App Store privacy answers declare usage data, and analytics as a purpose of identifiers. expo-observe collects both, and the old answers left them out.
- `app-store/privacy.config.json` and `app-store/accessibility.config.json` are gone. They fed the removed `asc privacy` and `asc accessibility` commands, and `app-store/README.md` lists the same answers.
- Use Expo's current service names (Expo Workflows, Expo Metadata, Expo Observe, Expo environment variables) in the READMEs, AGENTS.md and messages. The `eas` command, `eas-cli` and `eas.json` keep their names.
- The widget marks the name and photo `privacySensitive`, so the Lock Screen hides them while the iPhone is locked.
- Drop `metro.config.js`. It only stripped `console.log` and `console.info` from production bundles, and the app's own code has none outside the development menu, so it removed 14 library calls (614 bytes) and hid them from the Xcode console.
- The app version lives in `app.json` (`expo.version`), as in Expo's default template, instead of being read from `package.json`. That drops `@types/node` and the `types` entry in `tsconfig.json`. **Upgrading:** copy your `package.json` version into `app.json`. It is the App Store version; `appVersionSource: "remote"` only manages the build number, so without it the next store build goes out as 1.0.0.
- Drop the `expo.doctor` block from `package.json`. The React Native Directory check it turned on runs by default.
- The export compliance answer is `ios.config.usesNonExemptEncryption` instead of a raw Info.plist key. The built Info.plist is the same.
- `eas.json` drops the `ios/Pods` cache paths, since Expo Build serves CocoaPods from its own cache, and `credentialsSource: "remote"`, the default.
- `app-store/README.md` answers the expo-updates Device ID as not linked to identity, as Expo's privacy page does, and links Expo's privacy answers for Update and Observe.
- Drop `expo-web-browser`. Better Auth only opens it for a browser sign-in, and the app signs in with email codes, passwords and a native Apple identity token. The runtime version changes once.
- The update and offline banners animate when Reduce Motion is set to Never in the app and on in iOS. Reanimated also checked the system setting and skipped the animation.
- A guest who signs in with Apple keeps their guest data. The Expo auth client leaves the cookie off identity-token sign-ins, so the guest was never linked; the Apple button now sends the guest's cookie and origin.
- A screen in the app or auth stack that throws while rendering gets the error boundary to itself, and the boundary reports the error to Observe.
- The widget shows "Signed out" from the moment it's added. It used to have no layout until the app ran once, and the layout now ships in the build.
- Write the uploaded avatar into the image cache under its new URL, so the profile doesn't download the photo it just sent.
- The text fields write through `.set()` on their native state, the SDK 58 API, and `src/lib/native-state.ts` is gone.
- The System theme setting resets the appearance with `"auto"`, the value React Native documents for following the system. It reaches UIKit the same way `"unspecified"` did.
- Unsaved-changes prompts use expo-router's `usePreventRemove`, which ignores screens that are only preloaded.
- Screens navigate through `useRouter()` instead of the global `router`.
- Import native tabs from `expo-router/native-tabs`. The `unstable-native-tabs` path warns that it's deprecated.
- The large title setting on the home and search stacks is `headerLargeTitleEnabled`. `headerLargeTitle` is deprecated.
- The `Host` roots pass `Colors.primary` as `seedColor`.
- The sessions, sign-up, reset password, change password and profile loading screens pass `alignment="center"` to `Host`. SDK 58 top-aligns `Host` content, and those screens were laid out centered.
- The settings stack sets `unstable_settings.anchor`. `initialRouteName` is deprecated.
- `strokeBorder` takes `content` instead of `color`, which is deprecated.
- The Apple button and the skeleton field split `frame` into a fixed height and a `maxWidth`. SDK 58's `frame` takes one or the other in a call, not both.
- The sessions list and the onboarding progress bar animate with `Animation.smooth` instead of `easeOut`.
- `resolveDeepLink` unwraps dev launcher links, both the `?__expo_url=` form `expo start` now prints and the old `expo-development-client/?url=` form, and drops the other `__expo_*` launch parameters before it reads them.
- Picking a photo that fails no longer throws out of the profile screen, and a failed update download no longer leaves an unhandled rejection.
- Downloaded updates are excluded from iCloud backup.
- `npm run prebuild` regenerates the `ios` folder each time, SDK 58's default and what Expo recommends, so a plugin change or a switch between the dev and store variants never builds on stale native code.
- Production builds upload their source maps, and the deploy workflow publishes production iOS updates with theirs. It passes `--platform ios`, since eas-cli defaults to every platform and the export fails on one the app doesn't configure. `eas.json` needs eas-cli 28.1 or newer.
- Fix the profile and every account screen showing a loading state after a password change. The change starts a new session and the Convex token stayed on the old one, so `getMe` came back empty until the app restarted. Change password now asks Convex for a fresh token as it closes.
- Signing in after a sign-out no longer opens the tabs inside a sheet, and signing out from that sheet no longer crashes ("Modally presented controllers are being reshuffled"). The deep link handler now queues only links that arrive while signed out.
- Showing or hiding the password while the field has focus no longer throws "Unable to find the 'SecureFieldView' view". The revealed field takes focus through `autoFocus`.
- The sessions list shortens IPv6 addresses, so `2603:9001:61f0:bd30:0000:0000:0000:0000` reads `2603:9001:61f0:bd30::` and stays on one line.
- The row labels in Settings, Help and Search line up. The button rows' icons get a minimum width, so a wider symbol no longer pushes its label over.
- "Member since" on the profile lines up with the other fields instead of sitting in the middle.
- The Help section header, FAQ questions that wrap, and FAQ answers stay aligned to the leading edge. An answer shorter than the row was centered under its question.
- The haptics row keeps "Haptic feedback" on one line next to its switch.
- The offline and update banners stay clear of the iPhone Duo's status rail. They kept a fixed 12pt from each side, so on the Duo they ran under the time and Wi-Fi column.
- Profile photos upload through a `POST /avatar` action that checks the type (JPEG, PNG, HEIC or WebP) and the 5 MB limit before storing anything. `generateAvatarUploadUrl` and `updateAvatar` are gone; they let any user attach and delete someone else's file and left unattached uploads in storage.
- Hitting a rate limit says "Too many tries. Wait a minute and try again." instead of showing the limiter's raw JSON.
- Server errors show just their message. `formatError` returned the client's full error text, which carries the request ID and, on a dev deployment, the server stack; it now returns a `ConvexError`'s string data, or the `message` inside object data, and a generic message for anything else.
- The not-found screen's header says "Lost?" with a plain back chevron. The title sat inside `Stack.Header`, which only renders children with `asChild`, so the header showed "+not-found" and a back button labelled "(app)".
- The profile Save button is disabled while an email change is waiting for its code.
- The `expo-asset`, `expo-constants`, `expo-font` and `expo-widgets` ranges match the versions SDK 58 installs (`~58.0.21`, `~58.0.16`, `~58.0.12`, `~58.0.30`).
- The two daily cleanup crons no longer pin minute 0, so Convex spreads them across the hour. `convex/tsconfig.json` targets ES2023 like the Convex 1.51 codegen.
- The READMEs and `AGENTS.md` are rewritten for the template. The template README starts with a Quick start from `create-expo-app` to the simulator, explains how a deploy works and what the Free plan covers next to the paid plans, and walks through shipping in seven steps with the Expo, EAS and Convex commands: `eas env:set`, a Team App Store Connect key, `ascAppId`, Convex deploy keys from `npx convex deployment token create`, and deploying with `--ref main`. It also covers bumping `version` in `app.json` for a new App Store version, rolling back an update, protecting production, and setting up Resend with a Sending access key and click tracking off. It says Xcode has to be signed in to your Apple Developer team before the first `npm run ios`, because Sign in with Apple makes Expo CLI sign the app even for the simulator. `AGENTS.md` adds a vexpo section for coding agents, and the build error for missing config names `eas env:set`, since eas-cli 28 deprecates `env:create`. Both READMEs say vexpo is an independent project, not made, maintained or endorsed by Expo.
- Match Expo SDK 58.1.2: `expo` ~58.1.2, `@expo/ui` ~58.1.1, `expo-observe` ~58.1.1, `expo-router` ~58.0.35, `expo-secure-store` ~58.0.4, `expo-status-bar` ~58.0.6 `react-native-screens` ~4.31.0 and `react-native` 0.88.2.
- Resetting a password signs out every other session. Better Auth's `revokeSessionsOnPasswordReset` was off, so a stolen session outlived the reset.
- Auth rate limits are enforced. The default memory store lives inside one function run on Convex, so it never counted past one request; the limits are stored in the database now.
- An account scheduled for deletion can't change its profile, photo, email, password or linked accounts from a signed-in session until it's restored, through either Convex or the Better Auth endpoints. Resetting the password with an emailed code still works.
- A guest can't add an email, username or linked account to the guest session. Each one used to work and left an account that still counted as a guest, which the guest cleanup deleted after a week.
- Email OTP sign-in no longer creates an account for an address that has none. It made one with an empty name.
- Signing up with an email that already has an account emails the owner to say so, when email verification is on. Better Auth hides the duplicate from the app and sent nothing, so the sign-up screen waited for a code that never came.
- One-time codes are stored hashed.
- The password reset request goes to `/email-otp/request-password-reset`, so its 3-per-hour limit applies. The app used the generic send endpoint, limited to 3 a minute.
- Opening a sign-in or reset link only fills in the code when this app asked for a code for that email in the last 10 minutes. A link with someone else's address and code signed the user into that account, and moved a guest's data into it.
- The guest cleanup cron passes its cutoff along with the cursor. Every page after the first recomputed it, which made a different query, and Convex rejected the cursor, so the cron stopped after 50 guests.
- Deleting an account deletes its pending sign-in, verification and reset codes. The cleanup matched the bare email, and Better Auth prefixes each code's identifier with its type.
- `admin:createReviewAccount` with `reset` cancels a pending deletion and reports `passwordReset: false` when there was no password to reset.
- The apple-app-site-association file lists the app's deep-link paths instead of `*`, so `/api/auth` links on the Convex site stay in the browser.
- Convex auth recovers after the network drops. A failed token fetch left the app signed out of Convex until a restart; it now retries on foreground and reconnect, retries a 429, and times out a token request after 10 seconds.
- `store.config.json` no longer changes the runtime version, which kept a local `eas update` from reaching store builds after `metadata:pull`. `fingerprint.config.js` leaves `extra` out of the fingerprint, which changes the runtime version once.
- Cold launch doesn't wait for an update check. `fallbackToCacheTimeout` is back to the default, so a downloaded update applies on the next launch, and the banner says "Downloading update".
- The update banner no longer reloads the app because of a download it didn't start.
- Production builds upload their dSYMs to Expo Observe with `ios.uploadDebugSymbols`, so native crashes are symbolicated without a manual upload, and keep the dSYM zip as a build artifact. The build cache no longer saves `node_modules`, which EAS restores after install without overwriting anything.
- The App Store privacy answers add user content for the profile photo and bio, and coarse location for the country expo-observe derives from the IP address. The iOS privacy manifest declares the email, name, user id, photo and bio the app collects.
- The library picker no longer asks for photo access, which it doesn't need. Turning access down used to block setting a photo at all.
- Deleting an account works on a device with no passcode or Face ID. It required device authentication, and the confirmation dialog stays.
- Every screen compiles with the React Compiler. Thirteen components and hooks were skipped, mostly over values read inside `try` blocks.
- The keyboard's Next key moves to the next field on every form.
- Errors belong to the action that caused them. Sign-in, sign-up and the profile showed an earlier action's error over a later one's result.
- Code errors say whether the code is wrong, expired, tried too often or rate limited, from Better Auth's error codes instead of the message text.
- Cancelling an email change puts the current email back in the field.
- The photo button is disabled while a photo uploads or is removed.
- Sessions can be reloaded after a failed load, a revoked session leaves the list at once, and the list says when no other device is signed in.
- Delete account and Discard guest show that they're working and can't be tapped twice.
- Reset password goes back to the existing sign-in or forgot-password screen instead of pushing another one, and forgot password's Back works when the screen was opened from a link.
- VoiceOver reads "Error:" before error messages and announces each onboarding step.
- With email verification on, a new sign-up replaces an unverified, password-only account for the same email that has no live session and is over 5 minutes old, the life of its first code. Someone could sign up with another person's email first and keep the account after the owner verified it ([better-auth#11023](https://github.com/better-auth/better-auth/issues/11023)). Accounts made while verification was off are never replaced.
- The guest and pending-deletion checks also apply to requests that authenticate with an `Authorization: Bearer` session token. The Convex plugin turns that header into a session after the app's hook has already looked for one, so those requests skipped both checks.
- Guest status for those checks comes from the app's `users` row, so turning `GUEST_MODE` off doesn't let existing guests add an email or username.
- A guest signing into an account that's pending deletion no longer moves the guest's bio or photo into it.
- Password reset codes can only be sent through `request-password-reset`. The generic send endpoint with `type: "forget-password"` and the deprecated `/forget-password/email-otp` each sent 3 more a minute, so one address could get hundreds an hour.
- With email verification on, a daily cron deletes accounts that never verified, 1 to 8 days after sign-up, if they have no live session. A sign-up with a typo no longer holds its username forever.
- Sign in with Apple requires the nonce. Better Auth checks it only when the request includes one, so a captured identity token could be replayed without it.
- The display username follows the same format and reserved-name rules as the username.
- A photo upload whose attach step throws deletes the stored file.
- `admin:createReviewAccount` lowercases the email. A mixed-case address failed with "user not found after signUpEmail" on every run.
- Convex `db.patch` and `db.delete` calls pass the table name, as Convex 1.51 recommends.
- A session revoked from another device, by a password change or by a reset signs the app out right away. The app stayed signed in with every screen loading until it went to the background.
- A link that arrives while signed in but not ready, during onboarding or on the restore screen, is opened once the app is ready. A queued link to the home screen no longer pushes a second Home.
- The app remembers which codes it asked for across a relaunch, so a sign-in or reset link still fills in the code after iOS closes the app.
- Switching the sign-in method while a code is being sent no longer opens the code screen without an email.
- Leaving forgot password while the code is sending, by Back or the edge swipe, no longer opens reset password when the response arrives.
- Reset password's account field follows the email when a newer link opens the same screen.
- Signing out always finishes on the device and clears cached images. A failed sign-out request used to show "Couldn't sign out" on a device that was already signed out, and deleting or discarding an account showed an error after it worked.
- The revoke buttons on Sessions are disabled while a revoke is running.
- Retrying a failed update download shows its progress instead of keeping "Update failed".
- Email change shows why a code failed (wrong, expired, too many tries, rate limited, or the address is taken) instead of always "Invalid or expired code".
- The code field uses the ASCII number pad, so a device set to Arabic or Persian digits can type a code.
- The widget has a system background, so iOS 17 and later show it instead of "Please adopt containerBackground API", and it falls back to "Signed in" when the name is empty.
- Screen titles use `Stack.Title` instead of the deprecated `Stack.Screen.Title`.
- The theme passes its dynamic colors as `ColorValue`. The cast to `string` isn't needed with SDK 58's types.
- Sign in with Apple shows a message when iOS has no window to present the sheet in, which SDK 58 reports as `ERR_WINDOW_UNAVAILABLE` instead of crashing.
- `+native-intent` catches its own errors and opens the home screen, as the expo-router docs require.
- Sign in with Apple on an email that already has an unverified password account says to sign in with email instead of asking to try again.
- Drop `react-native-keyboard-controller`. Only its provider was mounted, and every form is SwiftUI.
- The onboarding pager animates between steps, and the Delete account and Discard guest rows pass the destructive role to SwiftUI.
- Store builds show the support email and issues link on the Help screen. They came from the gitignored `store.config.json`, which EAS doesn't upload, and now come from `extra.support` in `app.json`.
- The App Store privacy answers declare diagnostics for app functionality only, per Expo's Observe and Update guides, and note that expo-updates also collects the device id and crash data.
- The iOS app icon is an Icon Composer `.icon` (`assets/vexpo.icon`), so iOS 26 and later draw it with Liquid Glass and its dark and tinted variants. `icon.png` stays as the fallback.
- `npm run lint` runs `expo lint` with `eslint-config-expo`, as Expo's SDK 58 template does, including the React Compiler rules.
- The widget extension's bundle id and App Group are set explicitly from the app's bundle id instead of the plugin's fallbacks, which warned on every prebuild.
- The app checks for an update when it returns to the foreground and downloads it for the next launch. It skips the check while an update is downloading or waiting, which used to download it again every time, and a failed reload no longer leaves an unhandled rejection.
- Updates carry every image the app uses. `assetPatternsToBeBundled` limited them to the two brand icons, so an image added later rendered blank after an update.
- Production builds no longer register the `exp+` dev-client URL scheme, which only the development build needs.
- `tsconfig.json` keeps Expo's default excludes. The `.gitignore` adds the Metro health check, merge leftovers, `*.tsbuildinfo`, `*.pem`, `*.key` and `credentials.json`. `store.config.example.json` drops the deprecated `seventeenPlus`.
- Retrying a failed update download reloads the app when the download finishes. A retry after an update was already waiting left a flag set, so a later theme or motion change reloaded the app.
- The widget's avatar can't be left stale or left behind. Overlapping downloads could save the older photo, and a download still running at sign-out wrote the file after it was cleared.
- A code request counts as pending only within 10 minutes after it was made, so moving the device clock back no longer keeps it pending.
- The sign-in method switch is disabled while signing in or sending a code.
- An older Sessions load can't overwrite a newer one after a refresh, retry or revoke.
- Help keeps the feedback draft and rating while you search.
- Continue as guest opens onboarding, or the home screen once onboarding is done. The app showed a loading screen while the new guest's account loaded, which unmounted the sign-in screen before it could leave, so the guest stayed on sign-in.
- The app waits for the account to load before choosing between onboarding, the tabs and restore, so an account pending deletion doesn't show the tabs first.
- Settings > Privacy has a Share Diagnostics switch. It sets expo-observe's consent and is remembered across launches. Turning it off applies at once; turning it back on applies from the next launch, and Help disables Send feedback until then.
- Help has a feedback form that sends a message and an optional rating with `Observe.reportFeedback`.
- Sign-in, sign-up, guest upgrades and account deletion log events with `Observe.logEvent`, and photo uploads are traced with `Observe.startSpan`.
- Profile photos are cropped to a centred square and resized to 512×512 JPEG before upload. The camera opens on the front camera, and a denied permission offers to open Settings.
- The session is stored in the keychain as available when unlocked, on this device only, so it isn't restored to another device from a backup. Existing sessions keep working.
- Sign in with Apple sends Apple the SHA-256 of a random nonce and sends the nonce itself to the server.
- The widget also comes in the Lock Screen's rectangular and inline sizes.
- Password and bio fields stop at their maximum length, and the show-password button animates its symbol.
- The dev menu's copy items mark the clipboard as local only, with an expiry, so the value doesn't sync to other devices.
- The Settings footer shows the native version and build number from expo-application.
- Forgot password and reset password declare the screens they need below them with `unstable_requiredScreensBelow`, so a link that opens one directly still has a way back.
- Headers no longer force a title or tint color, so iOS 26's Liquid Glass headers adapt them to the content behind.
- Search keeps its header while the search field is active. iOS hid the navigation bar, and the list slid under the status bar.
- The Preferences row in Search no longer lists Dynamic Type, which Preferences doesn't have.
- "6‑digit" uses a non-breaking hyphen, so it no longer splits across two lines.
- The sign-in and sign-up subtitles reserve two lines, so the Sign in and Sign up switch stays put when you change screens.
- The last onboarding step keeps its button where Next was, says "Get started", and centers a title that wraps.
- Row icons and chevrons stop growing past the accessibility1 text size and the label takes the rest of the row, so large text no longer breaks "Feedback" mid-word.
- The code field shows its 24pt monospaced digits. The text field's own font came after the caller's in the modifier list and won.
- Disabled buttons dim the whole capsule, not only the label.
- Help, Profile and Sessions show a plain back chevron, and the back title on those screens and Privacy is "Back". Search opens them too, and the back button and its long-press menu said "Settings".
- The Sessions and Linked section headers line up with the other section labels, and the Sessions loading cards show in light mode.
- Privacy no longer repeats the restart note, and tells a guest they can discard their guest data rather than delete an account.
- The small widget fits a two-line name and keeps its text at the leading edge.
- The profile header shows a long email on one line, shortened in the middle, instead of wrapping it mid-word.
- Deleting an account revokes the user's Sign in with Apple tokens, as Apple asks of apps that offer it. After an Apple sign-in the app sends Apple's authorization code to Convex, Convex trades it for a refresh token, and the deletion job revokes that token. A native sign-in's code belongs to the app, so `APPLE_CLIENT_ID` on each deployment is now that deployment's bundle id (`<bundle id>.dev` on dev) and the client secret is signed for it. The app never used the `<bundle id>.signin` Services ID, and you can delete it in the Apple Developer portal. Users who signed in with Apple before the update are only revoked after their next Apple sign-in.

## [0.6.0] - 2026-09-14

- Fix `npm run eas:tf` and `npm run metadata:push` stopping with "EAS project not configured". The project id was only in `.env.local`, which `eas-cli` does not read, so it gave up before it got as far as loading that file, and `eas metadata` then worked on `com.example.vexpo`. `eas init` writes the id into `app.json` and the scripts are plain `npx eas-cli` calls again.
- Fix `npm run metadata:push` using the wrong key. `eas metadata` defaults to a submit profile named `production` and the template's is `testflight`, so it fell back to whatever EAS has stored. Both metadata scripts name the profile now.
- Add `npm run metadata:pull`, which writes `store.config.json` from the live listing. Editing a file the stores already agree with beats filling in placeholders.
- Fix the same env gap inside the CLI. Only `doctor` resolved `EAS_PROJECT_ID`, so every other command that shelled out to `eas-cli` got "EAS project not configured" and swallowed it. All four entry points resolve it now.
- Fix `vexpo apple credentials` registering `com.example.*` with Apple. It spawned `eas credentials` without the bundle id, and eas-cli re-read `app.config.ts` in a child process that never loads `.env.local`. The app's `EXPO_PUBLIC_*` env and the Apple team id go to the child now.
- `vexpo apple credentials` turns App Groups, Sign In with Apple, Associated Domains and Push Notifications on through the App Store Connect API, skips eas-cli's own capability sync, and says the App Group itself has to be made by hand, as do the READMEs. `expo-widgets` puts `group.<bundle id>` in both targets' entitlements, that sync sends a request Apple rejects in either direction, and Apple's API has no App Groups resource at all. With the sync off nothing else reads the entitlements, so every capability they ask for goes on through the API or signing fails. Push is on the list because `expo-widgets` writes `aps-environment` into the app entitlements whether or not the app sends notifications. Sign In with Apple goes up with the `APPLE_ID_AUTH_APP_CONSENT` setting Apple stores for it, and a capability Apple refuses only warns and links the identifiers page, so one rejection does not stop the wizard. Without the group the build reaches EAS, compiles, and fails at signing.
- `vexpo apple credentials -e development` and `-e development:device` work on the `.dev` identifiers. The development profiles in `eas.json` set `APP_VARIANT`, `app.config.ts` appends `.dev` to the bundle id when it is set, and eas-cli passes a profile's env in when it reads the config. So the command was putting the capabilities on the store identifier and then handing `eas credentials` a dev one with none of them. The App Group it names follows too.
- Fix Convex commands aimed at prod. The CLI reads `CONVEX_DEPLOY_KEY` out of `.env.local` and then ignores `--prod`, so `env list` and `env set` ran against dev while reporting prod. Prod commands blank the key first.
- `vexpo doctor --channel prod` reads the deployment through the logged-in session when there is no `.env.prod`. It used to skip the Convex, Resend and Apple env checks and say the env was unreadable.
- `vexpo doctor` reports a submit profile with no `ascAppId` on its own. The check hung off the App Store Connect integration check and only ran when that one passed, so a project that has never linked was the one case it stayed quiet for. Without `ascAppId` the auto-submit half of `npm run eas:tf` fails after the build is already uploaded.
- `vexpo full` calls the EAS step `EAS`. It called it `vexpo eas`, a command 0.3.0 removed.
- The next steps `vexpo full` prints name `vexpo asc connect` and `npm run metadata:pull`. Neither was there, and skipping `asc connect` is what breaks the submit half of `npm run eas:tf`.
- `vexpo asc connect` no longer says cloud auto-submits need the EAS to App Store Connect integration. They need the `ascAppId` the command just wrote.
- **Breaking:** rename `APPLE_SERVICES_ID` to `APPLE_CLIENT_ID` in `.env.local`. It was the only key that changed name on the way to Convex, so one name in your file meant a different one on the server. Rerun `vexpo apple services-id`, or rename the line yourself.
- Drop `EXPO_PUBLIC_SITE_URL`. It held the same value as `SITE_URL` and nothing in the app read it. `vexpo doctor` compares Convex's `SITE_URL` against the `SCHEME` in `app.config.ts` now, which is where the value comes from.
- Stop routing `APPLE_KEY_ID` to Convex. Nothing there reads it. `vexpo apple jwt` signs the client secret locally and only the secret goes up.
- Stop subscribing the Resend webhook to `email.suppressed`. It is a real Resend event, but `@convex-dev/resend` takes eight of the eleven types and logs "Invalid email event received" on the rest, so every suppression wrote a warning into the Convex logs and the branch that handled it never ran.
- Declare `1C8F.1` next to `CA92.1` in the privacy manifest. `CA92.1` covers the app's own user defaults and the widget reads the App Group suite, which is what `1C8F.1` is for.
- `vexpo asc privacy lint` takes `SURROUNDINGS` and `BODY`. Apple's questionnaire has sixteen data types and the list had fourteen, so a valid config came back as an error.
- Drop `NSMicrophoneUsageDescription` from the build. `expo-image-picker` adds it by default and the profile picker is `mediaTypes: ["images"]`, so every build shipped a purpose string for a permission the app never asks for.
- Restore `engines`, `exports`, `keywords`, `homepage` and `bugs` on both packages. The 0.5.0 release commit dropped them, so npm stopped warning anyone below the Node 22.12 floor the CLI needs.
- Drop the `export` on `DeepLinkHref`. Nothing outside `deep-link.ts` reads it.
- The scaffolder strips the EAS project id out of the packaged `app.json`, strips `ascAppId` and the App Store Connect key fields out of the packaged `eas.json`, and keeps every `store.config.*` except the example out of the payload. Whoever ran `asc connect` last would otherwise hand their ids and a local metadata draft to every new project.

## [0.5.0] - 2026-09-13

- **Breaking:** remove `vexpo apple eas-rotation-secrets` and `vexpo env convex-key`. Both only fed the deleted EAS workflows.
- **Breaking:** remove `--dry-run` from `vexpo lite` and `vexpo full`. `env push`, `convex migrate` and `asc accessibility push` keep theirs.
- **Breaking:** remove `vexpo apple asc-key --revalidate`. `vexpo doctor` checks the cached key against App Store Connect.
- **Breaking:** remove `vexpo asc accessibility url`. A top-level `url` in `accessibility.config.json` does it through `push`, and `show` prints it.
- **Breaking:** remove `--no-setup` from `create-vexpo`.
- Fix auth on the dev build. Every Better Auth call from `npm run ios` failed with "Invalid origin". The dev build's scheme is `vexpodev://`, and `trustedOrigins` only trusted it under `NODE_ENV === "development"`, which Convex sets on no deployment. It is `[SITE_URL, the dev scheme]` now, ungated.
- Fix change email. The profile called the core `changeEmail` route, which is off unless `user.changeEmail.enabled` is set. It goes through the email OTP plugin now, one code to the new address.
- Rate limit `/email-otp/request-email-change` and `/email-otp/change-email` at 3 a minute, like the other routes that mail or check a code.
- Strip the repo to the two packages and the template. Gone with it, the test suites, maestro, knip, dependabot, gitleaks, pre-commit, the GitHub workflows and issue templates, the docs folder, the contributing, security and conduct files, the nine EAS workflows, the config plugins, the debug screen, push notifications and `.env.example`.
- Two build modes, `development` and `production`. The `preview` profiles and channel are gone, and the CLI no longer pushes env to the EAS `preview` environment.
- Five template scripts instead of thirty-seven. `start`, `ios` and `prebuild` set `APP_VARIANT=development`, the name from the Expo app variants guide, in place of `APP_MODE`. Unset means the store app. `npx convex dev`, `CONVEX_DEPLOY_KEY= npx convex deploy` and `npm run ios -- --device` replace the ones that were one-liners.
- The auth emails carry an Open in app link. It opens the screen that takes the code with the email and code filled in.
- `resolveDeepLink` reads a scheme link the way iOS hands it over, with the first segment as the hostname. The path list is the ten the emails and the associated domain use.
- Sign out lives on the Profile screen and Delete account on Settings. Each was on both.
- Seven FAQ items on the Help screen instead of one.
- The Settings row asks a guest for what is actually missing. It said "Add a name and a photo" even after they had both.
- Drop the Copy version row from Settings. The version footer stays.
- The reset password screen uses `OtpField`, which takes an optional submit label and handler now.
- One `AuthModeToggle` for the sign in / sign up switch, one `Avatar` that owns the placeholder, one `PlainButton` for the four plain text buttons, and `AccountActions` in place of `DangerZone`.
- `Colors` is a plain import from `constants/theme`, and the button tokens are exported as `ButtonTokens`, the name every caller already aliased them to. `useColors()` returned a constant and touched no React state.
- Ship five font files instead of twelve, about 900 KB. The regular mono stays, the code fields use it.
- Remove all 245 `testID`s, the unused color tokens, the spacing and font-size tables, the haptic helpers, the `Constants` re-exports, the route-change logger and the update status text.
- `Material` has one look and a required tint. The single-use hooks live in the one file that uses each.
- The privacy screen has one row. The dev menu has three items, and Reset App Data clears SecureStore and localStorage together.
- `app.config.ts` lists the seven plugins that change the native project and drops every key that was already the default.
- Drop the `/eas-webhook` route and the logger behind it, `rotateKeys`, the `getAuthUser` export, `convex/validators.ts` and `convex/errors.ts`. Nothing read any of them.
- Drop the `accountDeletionAudit` table from the schema. A deployment that has it keeps its rows, so clear it from the dashboard's Data page if you want it gone.
- Account deletion clears the Better Auth `session`, `account` and `verification` rows and skips the tables the plugin list never fills.
- Turn Convex AI files off in `convex.json` and drop `convex/_generated/ai/`.
- Rewrite every help string, prompt and message in plain words, no semicolons. No more provisioning, orchestration, topology, SIWA or ASC.
- `.setup-state.json` holds the steps and an `updatedAt`. `lite` and `full` record a step as done or not, and `--fresh` no longer deletes `node_modules`, the lockfile, `ios/` or `.env.local`.
- `vexpo eas` creates channels only. `vexpo env push` drops the missing-keys list. `vexpo rebrand` drops the `.rebrand-backup/` copy and no longer runs oxfmt over what it writes.
- `vexpo accounts` drops the two questions whose answers changed nothing.
- Add `--what-to-test <text>` to `vexpo submit`. `testflight whats-new` stays for a build already up or a locale other than en-US.
- The Apple steps record only the fields later commands read. `vexpo apple credentials -e development:device` reads the `development` EAS env.
- Update the dependencies that can move. `@types/node` to 24, matching the Node the CLI runs on, and `zod` to 4.6.4. The rest are held on purpose. SDK 57 pins React, React Native and the native modules, `typescript` 7 fails `expo-doctor` against the expected `~6.0.3`, and `better-auth` 1.7 is blocked while `@convex-dev/better-auth` peers on `>=1.6.11 <1.7.0`.
- Shorten the App Store Connect checklist, the credentials README and the `app-store` config comments.
- `create-vexpo` renames `_gitignore` directly and no longer strips package.json fields the template does not have.

## [0.4.0] - 2026-09-08

- Add `vite` to the template's devDependencies. vitest 5 moved it to a peer dependency and the template's `.npmrc` sets `legacy-peer-deps`, so a fresh scaffold installed without it. `npm test` failed at startup with `Cannot find package 'vite'`, and `tsc` failed on the `vite/client` reference in the Convex tests. Inside this repo both passed, because the root install had a copy to fall back on.
- Drop the leading blank line in `.maestro/links.yaml`. It was the only flow file that started blank, so a fresh scaffold failed its own `npm run format:check`.
- Remove 1,012 comment lines across the template and both packages. What stays is the tooling directives and one line each for a trap someone would otherwise walk into, like `expo-image` ignoring `accessibilityLabel` without `accessible`.
- Use American spellings in the source. `colour`, `grey`, `labelled` and `recognise` were in comments, test names and the accessibility notes Apple reads.
- Rewrite all nine READMEs and every entry in this changelog as short bullets and plain sentences.
- Make the whole row tappable on `CapsuleRowButton`, the settings profile row and the search results. A SwiftUI `Button` only responds where it draws something, so the gap between the label and the chevron took the tap.
- Add `contentShape` to `CapsuleButton` and the resend row on the code screen too. Both had dead bands above and below the label.
- Add `__tests__/lib/hit-area.test.ts`, which reads the source for buttons missing `contentShape`.
- Tap the Debug row by id in `screens.yaml`. A tap by visible text goes to the label, which is why the flows never caught the dead rows.
- Cover forgot password, reset password and the linked screen in the flows. `links.yaml` opens the first two by deep link, and `screens.yaml` reaches the linked screen and turns the debug preference on before it taps the Debug row.
- Leave `+not-found` uncovered on purpose. `+native-intent.tsx` sends every unknown path to the root.
- Run the flows on the simulator the app was installed on. `smoke.mjs` handed `maestro test` no device, so a run after a clean build could pick a different one and fail with "Package com.vexpo.smoke is not installed".
- Exclude `.smoke-build` and `dist` from the published scaffolder. A local `npm run smoke` left 3GB there and the tarball packed at 1.2GB.
- Write the smoke flow's screenshot somewhere that survives the run. Maestro 2.8 deletes its artifact folder on a pass, so `scripts/e2e.mjs` sets `--debug-output` to `.maestro/debug`, the path the job already uploads.
- Exclude `.maestro/debug` from the scaffolder payload and assert that in the e2e. A local e2e run was leaving the screenshot and command log in every new project.
- Replace the glyphs in `vexpo doctor` and `vexpo env push` with the `ok`, `!!`, `xx` and `--` tags. Most screen readers read a check mark and a ballot x as nothing, so a pass and a fail sounded the same. Three tests pin it.
- Use the same tags in `create-vexpo`. Every scaffold step ended on a check mark, a cross or a warning sign, and the name prompt's validation error started with the cross.
- Use one accessibility hint per field across sign in, sign up and the profile. The email field had four wordings, the username three and the new password three.
- Raise the verification code field's Dynamic Type cap from xxLarge to AX3, so it meets Apple's Larger Text bar. The tracking between the six digits narrows as the size climbs. The fit is arithmetic and has not been measured on a device.
- Announce when the app is back online, not only when it goes offline.
- Make the debug screen's download bar announce its own percentage. The JavaScript side cannot see whether SwiftUI's value survives the `@expo/ui` bridge.
- Fix three rows in `docs/accessibility-audit.md` that said pass and were wrong. Larger Text, the VoiceOver banner row and the state row.
- Pull every Apple accessibility and nutrition label doc, 425 pages, into `refs/xcode-docs` and check the repo against it. `docs/accessibility-audit.md` lists one Apple rule per row with the file and line that satisfies it.
- Fix two Voice Control input labels that did not match the visible text. The revoke button and the guest avatar row now answer to what you can read on them.
- Add `vexpo asc accessibility url` to read and write the App Store accessibility link. Pass a URL to set it and `--clear` to remove it. It rejects anything that is not https.
- Note in `accessibility.config.json` that an app set to Dark under a Light system flashes white on launch. `userInterfaceStyle` is automatic and the in-app preference runs later, in JavaScript.
- Give the avatar row a hint and Voice Control input labels. Its `accessibilityLabel` on the container replaced what its children said, so VoiceOver never read the name or email.
- Announce "Revoking session..." when a session is revoked. Nothing read it before.
- Add `SectionLabel` headings to the three settings groups, so the headings rotor has something on that screen. `auth.yaml` and `guest.yaml` now scroll to the sign-out row.
- Add `contentShape` to Go Home, Skip, Cancel and Back to sign in. Those four plain-style buttons only responded on their glyphs.
- Move the widget's detail color into `constants/theme.ts`. The hard-coded `#8E8E93` was 3.26:1 on a light widget and the contrast test never saw it.
- Route the error boundary's announcement through `announce` in `lib/a11y.ts`.
- **Breaking:** match `accessibility.config.json` and `vexpo asc accessibility lint` to Apple's `AccessibilityDeclaration`, nine booleans plus a device family. The old four-level enum does not exist in the API, and `lint` rejects the old `features` map, so a project scaffolded before this release has to rewrite `app-store/accessibility.config.json` to the new shape. The template's copy is the reference. The linter also rejects a feature the device family does not have.
- Add `vexpo asc accessibility push` to send the declaration. `--dry-run` prints the plan, `--publish` moves the draft onto the App Store page, and a published declaration is reported instead of attempted. Every push sends all nine booleans.
- Measure non-text contrast in the contrast test, six control pairings at 3:1 next to the twelve text ones. `contrastRatio` blends a see-through color with what is behind it.
- Stop the `create-vexpo` spinner repainting for screen readers and `TERM=dumb`. It follows the same opt-outs color does and falls back to one plain line. `TERM=dumb` also stops getting color escapes, and `section()` no longer draws a box-drawing rule off a terminal. Eight new tests.
- Gate the colors in the template's `scripts/clean.mjs` the same way, with the `ok`, `xx`, `!!` and `--` tags.
- Document the accessibility rules in the template README. It has `useDynamicFont`, the color tokens and contrast test, `fail()` and `succeed()`, when to override SwiftUI's labels, and `accessible` on an `expo-image` `Image`.
- Drop `tertiaryLabel` from the palette. It was 2.58:1 in light and 4.18:1 in dark, under the 4.5:1 WCAG AA asks for. `__tests__/lib/contrast.test.ts` measures twelve pairs across all four appearances.
- Stop pinning a point size on the tab labels. A fixed `fontSize` on a native tab label opts it out of Dynamic Type.
- Say what backs each feature in the accessibility declaration note, and that all of it was verified statically. `app-store/README.md` notes that nothing ships the declaration automatically.
- Stop `vexpo` writing color when stderr is not a terminal or `NO_COLOR` is set. The `ok`, `xx`, `!!` and `--` tags keep the meaning with the escapes off.

- Announce every error every time it happens. `StatusText` announced from an effect keyed on the message, so a repeated identical error was silent. The announcement moved to `fail()`, every raise site goes through it, and `form-result.test.ts` covers the repeat.
- Announce success once. `succeed()` and `SuccessText` both announced, so saving a profile spoke twice. The email change branch now announces the verify step it opens.
- Stop a successful account delete firing the error haptic. `useSignOutMutation` buzzed on entry, before the Face ID gate.
- Add `accessibilityState` to the Apple button, so VoiceOver says when it is disabled.
- Scale the widget text with Larger Text. Its two rows passed `font({ size })` with no text style, which is a fixed size.
- Add a `hint` to `CapsuleRowButton` and use it on the five rows that open the Settings app or a support link.
- Drop three `accessibilityLabel`s on images that did nothing. expo-image ignores a label without `accessible`, and none of the three should be read anyway.

- Drop every runtime dependency from `npx create-vexpo`. execa, kleur, ora and prompts brought 31 packages. `tty.ts` handles colors, the spinner and the prompt in 87 lines, and `proc.ts` returns an exit code in 27.
- Run knip over the template. `knip.json` ignored `templates/**`, so 12,000 lines shipped with no dead-code check. The knip job installs the template's dependencies first, about 45 seconds on a job that was 14.
- Remove 1,454 lines of duplication across 152 files. The tests shared temp-directory fixtures, process stubs, push-token seeding and auth env setup. 48 hand-cast mocks moved to `vi.mocked`, which caught a bad fixture in `deep-link.test.ts`.
- Share the linters' guards, declare the six setup flags once, publish both packages in one release step, draw the app icon through one `BrandIcon`, and move the Maestro flows onto four shared subflows.

- Test every Convex function, 31 of 31, up from 16. 205 tests, up from 164.
- Cover help, debug and change-password in `.maestro/screens.yaml`. `linked`, `forgot-password` and `reset-password` stay out because they are deep-link-only and expo-dev-launcher claims the scheme on a development build.
- Go through the search tab and back out of sign-up with "Not now" in `guest.yaml`.
- Document two Maestro traps in `docs/troubleshooting.md`. A `testID` on a `Text` never shows up in Maestro with `@expo/ui`, and the deep-link alert needs a simulator reboot.

- Catch the template up to the SDK 57 patch matrix, with `expo` 57.0.21, `expo-updates` 57.0.21, `expo-router` 57.0.20, `expo-dev-client` 57.0.18, `@expo/ui` 57.0.17 and the other `expo-*` packages. `expo-doctor` passes 21/21.
- Move the toolchain to `vitest` 5, `oxfmt` 0.67 and `oxlint` 1.82 in both trees, `knip` 6.35 and `@vitest/coverage-v8` 5 at the root, and `jose` 6.2.12 and `convex-helpers` 0.1.124 in the template. Re-pin the codeql, release and scorecard actions, with `codeql-action` at v4.37.9.
- Leave the fourteen advisories in the template lockfile. Three are `decode-uri-component` under `expo-router`, whose fix is pure ESM and would break the install. The other eleven are `uuid` under `xcode`, which never ends up in the app binary.

- Keep `.disabled()` on the prominent button whatever the caller passes. It emitted `disabled ?? false` on every render, so leaving the prop off overrode an inherited disabled state rather than picking it up. Welcome, the error boundary and `+not-found` all leave it off.

- Verify the webhook and push payloads instead of casting them. `withWebhook` took its type from the caller and got there with `JSON.parse(rawBody) as T`, so a verified sender could still send the wrong shape. Options carry a `parse` now, and a body that fails it gets a 400 before the handler runs. `pushSender` checks the Expo tickets and receipts the same way.
- Give the sessions load a stable identity with `useCallback`. The effect captured the first render of `load`, which works only while it closes over nothing but setters. `useNetwork` moves its settle-flag reset into the cleanup that already clears the timer.
- Cache the iOS build in CI and skip it when nothing native changed. The job took 22 minutes and `xcodebuild` was 15 of them, on pull requests that mostly never touch native code. Derived data moves to `.smoke-build` next to the native project, and CI keys the cache on `package-lock.json` and `app.config.ts`.
- Derive the details indent in `vexpo doctor` from the tag width. The severity tag went from one character to two and the line under it was a hardcoded seven spaces.

- Add a home screen widget. `src/widgets/status-widget.tsx` is `@expo/ui/swift-ui` components with a `'widget'` directive, so the layout is TypeScript rather than Swift, and `use-widget-sync.ts` sends a new snapshot whenever auth state changes. Prebuild puts the app group entitlement on both targets, so the dev variant gets its own.
- Report startup metrics with `expo-observe`. `ObserveRoot` wraps the root layout and `markInteractive()` fires in the same effect that hides the splash, so Time to First Render and Time to Interactive both land. Release builds only.
- Install the dev and production builds side by side. `APP_VARIANT` was read in `app.config.ts` and written nowhere, so a dev build and a TestFlight build collided on device. The dev scripts and the EAS `development` profile set it now, and it adds `.dev` to the bundle id and the URL scheme and `(Dev)` to the name.
- Add `npm run atlas`, `atlas:export` and `repack`. Atlas serves the bundle explorer in production mode, and repack puts a fresh JS bundle into a build you already have, so a JS-only change can be checked against a real signed binary without another EAS build.
- Add `vexpo testflight feedback` and `vexpo testflight crashes`. Both print the date, tester email, device, OS and comment, newest first. Reading what a tester sent used to mean opening App Store Connect.
- Add `.eas/workflows/register-device.yml`. It pauses on an Apple device registration request, shows a QR code on the run page, then builds `development:device` with a refreshed provisioning profile.
- Add `npx vexpo convex --eas` for an EAS-managed Convex team. Creating a project directly fails there with `is managed by oauth:...`, so this runs `eas integrations:convex:connect` and carries on with the rest of setup. It reads `eas integrations:convex:project` first and stops if the app already has one.
- Ship a `.mcp.json` pointing at the Expo MCP server, and point the README at Expo Skills. A fresh scaffold had no agent config at all.
- Gate the rollout and the store submit on approval. `rollout.yml` is three jobs now, publish, wait, then take it to 100%, and `deploy-production.yml` waits between the build and the submit. `development-builds.yml` is gone, since it did what `npm run eas:dev` already does from a terminal.
- Run `vexpo rebrand` during the scaffold, so the first commit carries your identity instead of the template's. It skips under `-y`, `--no-install`, the new `--no-brand`, and anything without a TTY.

- Add guest mode. "Continue as guest" on the sign-in screen creates a real Better Auth session through the anonymous plugin, so every `authQuery` and `authMutation` works with no branching. `GUEST_MODE=false` on the Convex deployment turns it off.
- Move a guest's bio, avatar and push tokens to the account on sign-up or sign-in. `users.mergeGuestData` runs in Better Auth's `onLinkAccount` and never overwrites. The name stays on the sign-up form, pre-filled.
- Sweep abandoned guests daily with `purgeAbandonedGuests`. A guest is gone after `session.expiresIn` (7 days) of idle. Leaving guest mode from settings purges on the spot.
- Give a guest the profile screen minus username and email. The avatar header shows "Tap to add a photo" instead of the placeholder address.
- Add a `hasAccount` guard for sessions and password change. Settings gets a "Create an account" row and one "Discard guest data" action. `useAuthStatus` is the one place that reads the difference.
- Delete the `users` row, the avatar blob and the push tokens when an account is hard-deleted. `purgeUser` skipped the `user.onDelete` trigger, so every purge left an orphan row. Both paths call `purgeAppUser` now.
- Re-fetch the Convex JWT when a guest becomes an account. `useBetterAuthForConvex` keyed `fetchAccessToken` on nothing, so Convex kept the guest's token and the profile card stayed on "Loading...". It keys on the user id now.
- Move the guest sign-in copy out of the hook as `guestSignInError`, with a test. The rate-limit line says "wait" because guests share an IP behind a NAT.
- Test `use-theme`'s `setTheme`. "system" has to go to UIKit as `unspecified`, or choosing System pins the app to the last scheme.
- Test `useAuthStatus` and `dismissAuth`. An account from before the anonymous plugin has no `isAnonymous` field, so anything but exactly `true` reads as an account.
- Add `.maestro/guest-mode-off.yaml`, which asserts both entry points lose the button. It is off the suite list because it only means anything against a deployment with the flag set.
- Add `.maestro/guest.yaml`. Its first run caught the JWT bug, the profile screen behind the wrong guard, and the placeholder email in the header. It runs first in the suite and has no Face ID gate, so it runs on EAS.

## [0.3.3] - 2026-08-30

- Pass the Maestro suite end to end, 4/4 locally on iPhone 17 and iOS 26.5, 3/3 on EAS on iPhone 16 and iOS 18.3.
- Run `auth.yaml` first from `scripts/e2e.mjs`. Maestro plans a folder in reverse alphabetical order, so it ran last.
- Turn the dev menu off through the `EXDevMenu*` defaults in `scripts/e2e.mjs`. Its sheet opened 13 seconds into every relaunch and blocked every screen id.
- Enroll a biometric and answer the Face ID prompt in `scripts/e2e.mjs`, so the delete step runs unattended.
- Fix three flow bugs. `launch.yaml` only took a screenshot, the search dismiss reads `Close` or `Cancel` depending on the simulator, and the edge swipe back does not register everywhere.
- Build the EAS end-to-end job from a new `preview:simulator` profile. The development profile came up on the server picker with no Metro.
- Keep `zz-delete-restore.yaml` local. The EAS simulator has no enrolled biometric.
- Assert the privacy rows in `tour.yaml` instead of the disclaimer, which an inner `Text` never exposes to Maestro.
- Add two findings to `docs/troubleshooting.md`. Copy in a screenshot is not always matchable, and a flow run alone starts signed out.
- Rename the template's Vitest config to `vitest.config.mts`, which drops the CommonJS deprecation warning on every `npm run test`.
- Move six field handlers and `setNativeValue` from `runOnJS` and `runOnUI` to `scheduleOnRN` and `scheduleOnUI`, which Reanimated 4 renamed.
- Keep the cross-fade into onboarding under Reduce Motion. Both branches were already opacity only.
- Build the banner animations once at module scope instead of on every render.
- Animate the onboarding progress bar and the sessions list at 200ms ease-out, with a jump under Reduce Motion. A `toSeconds` helper is next to the `Duration` tokens because `@expo/ui` measures in seconds.
- Use the platform push transition on both stacks. The forced `slide_from_right` and `fade_from_bottom` broke the back swipe.
- Slide the offline and update banners in and out through an `Animated.View`, 200ms in and 150ms out. `@expo/ui` has no `transition` modifier. Reduce Motion keeps the cross-fade.
- Fire haptics on outcomes and value changes only. 35 `haptics.light()` calls on plain taps are gone, four moved to `selection()`, and tab presses lost theirs.
- Fix profile photo uploads, broken since SDK 56. `expo/fetch` replaced the `Content-Type` with the blob's empty type, so Convex answered `400 BadHeader`. The upload sends `arrayBuffer()` bytes now.
- Retry a failed `/convex/token` call three times with backoff, and only return `null` on a 4xx. A phone coming back from lock stayed on the profile skeleton after one dropped request.
- Catch the template up to the SDK 57 patch matrix, with `expo` 57.0.18, `expo-router` 57.0.17, `expo-updates` 57.0.19, `@expo/ui` 57.0.14, `react-native` 0.86.3 and twelve more. `expo-doctor` passes 21/21. The toolchain moves to `oxlint` 1.80 and `oxfmt` 0.65.
- Hold `better-auth` and `@better-auth/expo` at 1.6.23. `@convex-dev/better-auth@0.12.5` declares `better-auth <1.7.0`.
- Leave the eleven moderate advisories in the template lockfile. All trace to `uuid` under `xcode`, which never ends up in the app binary. The `image-size` root under Metro is gone.

## [0.3.2] - 2026-08-23

- Send a fresh code and open the verify screen when someone signs in with an unverified account, or signs up again with the same address. Better Auth answered with a bare 403 before. Neither path reveals whether the address exists. Lite-mode scaffolds don't change.
- Say a username is taken and focus the field, instead of the generic "different email or username" line.
- Map Apple sign-in errors to plain English through `appleErrorMessage`. The red row was showing a Swift exception with a file and line. Cancel stays a no-op and a 429 says to wait.
- Forward Apple's `givenName` and `familyName` on `signIn.social`. Apple sends the name once and never again.
- Test native Sign in with Apple over the Better Auth HTTP routes, with a locally signed ES256 token and Apple's JWKS stubbed. `jose` is a declared devDependency now.
- Stop showing raw transport errors. Four catch blocks showed `Error.message`, so a dropped connection put "Network request failed" under the form. `formatError` gives everything but a ConvexError one plain line.
- Document two Maestro traps in `docs/troubleshooting.md`. `clearState: true` re-raises the first permission alert, and `scrollUntilVisible` reports COMPLETED without moving.
- Pin `convex-helpers` exact and move the pair to `convex@~1.45.0` with `convex-helpers@0.1.123`. A fresh scaffold now passes strict peer resolution.
- Catch the template up to the SDK 57 patch matrix, with expo and expo-router at 57.0.15, expo-updates 57.0.16, `@expo/ui` 57.0.12 and eleven more.
- Bump oxlint 1.79, oxfmt 0.64, vitest 4.1.11, knip 6.32 and convex-test 0.0.56, and refresh the template's Convex codegen output.
- Turn off the four react rules new in oxlint 1.79. They misfire on the worklets, the sessions mount fetch and Convex's `useAuth` prop.
- Bump nanoid 3.3.18 and postcss 8.5.26 in the template lockfile.
- Bump nanoid to 3.3.18 in the toolchain lockfile. The low esbuild advisory stays because the fix is a major.
- Say why the pod plugin isn't redundant in `plugins/README.md`, and fix the typescript range the pinning docs quoted.
- Rewrite the CLI help, the next-steps block and `.env.example`. The "~60 seconds" claim is gone because nothing measured it.
- Rewrite every README and guide as sentences.

## [0.3.1] - 2026-07-31

- Run `create-vexpo` on execa 10.
- Ship oxfmt 0.61 in template scaffolds. `^0.58.0` never allows 0.61.
- Refresh convex 1.42.3, `@convex-dev/resend` 0.2.6, `@types/react` 19.2.18 and oxlint 1.76.
- Build the CLI on TypeScript 7.0.2, with knip 6.30, oxfmt 0.61 and oxlint 1.76. The template stays on TypeScript 6.0.3, which SDK 57 pins.
- Hold `better-auth` and `@better-auth/expo` at 1.6.23, pinned exact. 1.6.24 drops every plugin action off the client type under TypeScript 6.
- Re-pin the five GitHub Actions and check every SHA against its tag. That caught a setup-node pin labeled v6 pointing at v7.

## [0.3.0] - 2026-07-30

- Stop `create-vexpo` reflowing `eas.json` on every scaffold, so a fresh scaffold passes `npm run format:check`. The scaffold e2e runs oxfmt over a whole project now.
- Ship `store.config.json` from a tracked `store.config.example.json`. The working copy is gitignored, so the release runner had nothing to copy. `vexpo rebrand` rewrites both.
- Declare `engines.node >= 22.12` in the template. It was documented as Node 20 and enforced nowhere.
- Patch postcss 8.5.25, nanoid and brace-expansion 5.0.9 in the lockfiles. The eleven moderates stay because npm's fix is a downgrade to SDK 46.
- **Breaking:** rename `scripts/clean.ts` to `scripts/clean.mjs`, and drop `scripts/_run.mjs` and the `tsx` devDependency.
- Drop six npm scripts that were plain aliases. `convex:logs`, `convex:insights`, `convex:dashboard`, `convex:codegen`, `metadata:lint` and `metadata:pull`. Run the underlying command directly.
- Declare `sf-symbols-typescript` as a devDependency. Two files import it and it only worked because npm happened to put it at the top level.
- Drop the dead `Haptics` export and the `export` on `DeepLinkRoutes`.
- Warn in `.env.example` that a `CONVEX_DEPLOY_KEY` there beats `--prod` on every convex command.
- Write Maestro screenshots to `.maestro/screenshots/`, and point the flows at `npm run e2e`.
- Open the dev bundle by deep link in the auth flow. The launcher's server row never resolves on a simulator.
- Deny the push permission alert at launch in the auth flow. SpringBoard draws it outside the accessibility tree.
- Add `npm run e2e` to run the Maestro flows locally. `scripts/e2e.mjs` finds a JDK, reads the bundle id, makes up a test email, builds the deep link and resets the simulator keychain.
- Name every index `by_<field>`, the convention Convex's own `guidelines.md` states. Five of eight broke it.
- Make `pushTokens.revoked` a required boolean. A row without it matched neither of `cleanupStale`'s index ranges.
- Name the device behind the app's own sessions. iOS reports them as `<AppName>/1 CFNetwork/...`, which printed raw. `deviceLabel` moved to `src/lib/device.ts` with a test.
- Fall back to the theme's `card` color in `<Material>` under Reduce Transparency, instead of a hardcoded near-black.
- Fix the FAQ's delete-account answer. It said "permanently" where the code gives a 30-day grace window.
- Drop the Share Analytics toggle. It wrote to a preference nothing read.
- Gitignore `store.config.json`. `vexpo review-account` writes a generated password into it.
- Pass `appBundleIdentifier` in `convex/auth.ts`, so Better Auth accepts a native Sign in with Apple token.
- Strip the App Store Connect identity out of `eas.json` when `create-vexpo` scaffolds. The scaffold e2e and a gitleaks rule both guard it.
- Run the secret scan in the pre-push hook, on the pushed commits only. Without gitleaks installed the hook says so and continues.
- Skip doctor's `project-info` check when you are logged out, instead of guessing the project was deleted.
- Say "logged out" and name the fix on every eas-cli failure caused by it. The useful line was on stdout and vexpo only printed stderr.
- Fall through to the external group in `testflight invite` when an outside email hits an internal group. An explicit `--group` gets the explanation instead of a bare 409.
- Check group membership in `testflight invite` before adding a tester. Re-adding a member 409s.
- Report a pending Beta App Review as success in `testflight invite`. The tester is in the group, and Apple sends the email once a build is installable.
- **Breaking:** drop `vexpo eas`. Every part of it was eas-cli. Run `eas init` yourself or `vexpo full`, and `vexpo env push` for the env sync.
- Say in `vexpo testflight whats-new --help` when to use it. It is for a build that's already up, or a locale other than en-US.
- Print the whole group id in `testflight groups list`. The 8-character prefix 404s everywhere you paste it.
- Start Metro before the build in the template's `ios`, `ios:dev` and `ios:device` scripts, through a new `--build` flag on `scripts/dev.mjs`. The app was launching against a dead port.
- Catch template deps up to SDK 57, 34 packages, including `expo` 57.0.9, `expo-router` 57.0.9, `expo-updates` 57.0.11 and `react-native` 0.86.2. `expo-doctor` is 20/20.
- Expect a one-time runtime version bump from the two template changes above. Scripts and dependency versions are both fingerprint sources.

## [0.2.3] - 2026-07-14

- Explain the key picker in `vexpo asc connect` when the EAS key store isn't empty, and print the recovery on failure. Doctor's `asc-integration` hint matches.
- Document the two-key end state. The local `credentials/` key serves `eas.json` and CLI submits, and the EAS-managed key serves cloud auto-submits.
- Catalog the manual half of the ASC dashboard in `app-store/README.md`, split by what `metadata:push` re-pushes and what stays manual.
- Write the cached ASC key's `ascApiKeyPath`, `ascApiKeyId` and `ascApiKeyIssuerId` into the `eas.json` submit profiles from `vexpo submit` and `vexpo asc connect`. Without them a stale EAS-stored key wins silently.
- Fix `vexpo testflight invite`. Attach through `betaGroups`, drop the `apps` relationship App Store Connect rejects, and resolve the app's internal group when `--group` is omitted.
- Fix `vexpo testflight whats-new`. The localizations endpoint rejects `filter[locale]`, so the locale is matched client-side.
- Pass `--private-key-path` to Metro from the new `scripts/dev.mjs` once the OTA cert is wired. `dev`, `start` and `ios` route through it.
- Read `.env.prod` in the template's `convex:deploy`, so the dev deploy key in `.env.local` can't send a prod deploy to dev.
- Generate a real password in `vexpo review-account` when the placeholder is still in `store.config.json`, create the account on prod in the same run, and rotate an existing account's password.
- Check `eas login` in setup prerequisites and in doctor, so a logged-out eas-cli fails at the start.
- Document the Maestro limits found live. The auth flow is lite-mode-only once verification is on, and synthetic taps can miss the SwiftUI submit button on local dev clients.
- List every step from scaffold to TestFlight in the template README's Ship path, with the four human moments marked, and add a Ship path playbook to `AGENTS.md`.
- Provision the prod deployment in `vexpo resend` too, whenever a prod site URL exists.
- Stop `vexpo resend --repoint` deleting the other channel's live webhook.
- Report an unreadable Convex env as a doctor warn instead of failing every var as "not set".
- Move `releaseNotes` and `promoText` under `info.<locale>`, the shape `eas metadata:lint` accepts.
- Drop the placeholder App Review notes key on rebrand instead of blanking it. An empty string fails `eas metadata:lint`.
- Un-ignore `certs/certificate.pem` in the template `.gitignore`.
- Document in troubleshooting that editing a Resend key's permission rotates its token.
- Derive `CONVEX_DEPLOYMENT` from the deploy key's prefix in `vexpo adopt` and `vexpo lite`. eas-cli 21 writes only `CONVEX_DEPLOY_KEY` to `.env.local`.
- Stop passing `--deployment` to the Convex CLI for the deployment in `.env.local`. The flag needs a user login. Cross-deployment reads keep it.
- Extend `vexpo rebrand` to the whole scaffold. It now rewrites the `convex/env.ts` fallbacks, the README title and hero images, `.env.example` and `package-lock.json`.
- Write the bare app name as the App Store title, and keep App Review notes a user wrote.
- Run the project formatter over every file rebrand rewrites.
- Insert the `@ramonclaudio/vexpo` devDependency sorted in `create-vexpo`.
- Match DerivedData by package name, case-insensitive, in the template `clean.ts`.
- Change the deep-link test fixtures to a `test://` scheme.
- Point the README's App Attest recovery steps at the vexpo repo's removal commit.
- Add an agent setup path, with a fresh-scaffold playbook in the template `AGENTS.md`, a paste-in prompt in both READMEs, and a pointer in the next-steps output.
- Bump convex 1.42.2, oxlint 1.74, oxfmt 0.58, vitest 4.1.10, knip 6.26, tsx 4.23.1 and the codeql action pins. `expo-doctor` 20/20.

## [0.2.2] - 2026-07-08

- Put every section label and plain-text screen title in the VoiceOver Headings rotor with `accessibilityAddTraits(["isHeader"])`, and mark the update banner `updatesFrequently` while a download runs ([expo/expo#47387](https://github.com/expo/expo/pull/47387), shipped in `@expo/ui` 57.0.3).
- Flag an invalid OTP code with a destructive capsule ring via `strokeBorder`, and keep the avatar slot's footprint during upload with a dashed circle stroke ([expo/expo#47426](https://github.com/expo/expo/pull/47426), shipped in `@expo/ui` 57.0.3). Both had waited on a release since 0.1.11.
- Bump the template to Expo SDK 57.0.4. `expo install --fix` aligns 14 drifted packages, and `expo-doctor` passes 20/20.
- Bump template `better-auth` and `@better-auth/expo` to 1.6.23, `@convex-dev/better-auth` to 0.12.5, and `convex` to `~1.42.1`.

## [0.2.1] - 2026-07-03

- Fix `rebrand --force` re-runs after a rebrand whose app name had quotes or backslashes. The config markers are escape-aware now.
- Refuse the template's placeholder demo password in `vexpo review-account`.
- Point accounts whose Convex team is managed by the EAS integration at `eas integrations:convex:connect` and `vexpo adopt` when provisioning fails.
- Drop `doctor --redact`. It was an internal screenshot helper.
- Drop the unused `react-dom` and `expo-symbols` dependencies, the dead `react-dom` override, and a handful of dead exports.
- Drop 19 uncalled `expo-notifications` wrappers from `notifications.ts`.

## [0.2.0] - 2026-07-03

- **Breaking:** rename the colon commands. `asc:connect`, `asc:privacy`, `asc:accessibility` and `convex:migrate` are now `asc connect`, `asc privacy`, `asc accessibility` and `convex migrate`. `vexpo eas` is a registered command.
- **Breaking:** raise the Node floor to `>=22.12`, which `commander@15` and oxlint's platform binding require. CI tests the exact floor.
- Write Convex env values through a `0600` temp file instead of argv, including in the CI JWT rotation script.
- Cap `Retry-After` at 30s, throw the real status on exhaustion, and stop reporting a transient Resend 429 as "invalid key".
- Fail loud in the CLI plumbing. An `eas env:list` failure is distinct from an empty deployment, garbled JSON throws, spawn errors include the real cause, and ASC auth errors propagate.
- Survive quotes and backslashes in app names in `vexpo rebrand`, and make a re-run a clean no-op.
- Replace ten per-command `try/catch` copies with one error boundary in `cli.ts`.
- Share the SwiftUI form primitives across screens. The profile screen drops from 858 lines to composed sections.
- Read the native OTP field on submit so all six digits are seen, re-announce repeated errors to VoiceOver, stop notification listeners re-subscribing, and clear stale delete-account errors on retry.
- Chunk push sends at Expo's 100-message limit, enforce the webhook body cap while streaming, and count only accepted tickets as `sent`.
- Bump template `better-auth` and `@better-auth/expo` to 1.6.22 and `convex` to `~1.42.0`.
- Drop `expo-sharing`, 15 unreferenced fonts (about 2.1MB per binary), dead design tokens and the template author's LICENSE from every scaffold.
- Use the locally packed CLI in the template CI job, match npm's forced-include rules in `pack-guard`, and make a half-failed publish re-runnable.
- Fix the docs against source. The stale App Attest section is gone, CI token scopes are cataloged, and the 60-second claim is about provisioning only.

## [0.1.11] - 2026-07-02

- Move every SF Symbol onto native `font` and `dynamicTypeSize` scaling and delete the `useSymbolSize` workaround ([expo/expo#46714](https://github.com/expo/expo/pull/46714), [#46774](https://github.com/expo/expo/pull/46774)).
- Rebuild the loading skeletons on `redacted("placeholder")` so they track the live layout ([expo/expo#47269](https://github.com/expo/expo/pull/47269)).
- Redact emails, session IPs and device identifiers in the app switcher snapshot via `privacySensitive`, and mark the debug OTA status `invalidatableContent` while a check runs.
- Wire the template against released `@expo/ui` only. `accessibilityAddTraits` and `strokeBorder` stay documented until a release ships them.
- Announce async state changes to VoiceOver. The offline and update banners, username availability, OTA check outcomes and session revoke failures.
- Collapse fragmented VoiceOver stops with `accessibilityElement`, alias unspeakable Voice Control labels, and meet the 44pt touch target on every plain text button.
- Scroll the OTP, restore-account and crash screens at accessibility type sizes so no control can scale off-screen.
- Mirror the welcome hero with per-axis `scaleEffect`, settle search flicks on row boundaries with `scrollTargetBehavior("viewAligned")`, and bold the name in the home greeting.
- Anchor the `ios/` excludes in `.gitignore`, `.easignore` and the create-vexpo copy filter so a local module's `modules/*/ios` sources survive packaging.
- Skip Scorecard analysis and npm publish on forks, the same guards as [expo/expo#45782](https://github.com/expo/expo/pull/45782) and [#45859](https://github.com/expo/expo/pull/45859).

## [0.1.10] - 2026-06-30

- Upgrade the template to Expo SDK 57. React Native moves 0.85 to 0.86, `react-native-reanimated` to 4.5, `react-native-worklets` to 0.10 and `react-native-gesture-handler` to 2.32, and the `expo-asset` and `expo-status-bar` config plugins are registered. `expo-doctor` passes 20/20.

## [0.1.9] - 2026-06-30

- Fix the template's auth, which did not work out of the box. `expectAuth: true` paused the Convex socket until sign-in, so every pre-auth query hung.
- Forward the `.env.local` public identity into the `eas submit` subprocess, so it resolves the real app instead of `com.example.*`.
- Read the `apple eas-rotation-secrets` identity from saved state instead of `.env.local`, so it no longer aborts `vexpo full`.
- Stop `vexpo env push` printing raw Convex secrets in the plan, force the Convex overwrite on re-push, and exit nonzero on failure.
- Report a transient App Store Connect lookup error in `vexpo submit` instead of "no app record", keep cached step outputs on a live-check refresh, and redact identifiers in `vexpo doctor --json --redact`.
- Poll Expo push receipts on a cron so `DeviceNotRegistered` tokens get marked dead, and bundle the brand icons in OTA updates.
- Cut the unwired App Attest stack to a documented optional add-on, and drop the `fingerprint:diff` CI job that failed on every scaffold.
- Patch the `shell-quote`, esbuild and `@babel/core` advisories in the template tooling, and update Convex, Better Auth and Resend to the latest SDK 56 compatible versions.
- Harden CI. SHA-pin every action, add `dependency-review`, OpenSSF Scorecard, a Dependabot cooldown, a Node 20/22/24 matrix, an `npm pack` guard and a `knip` gate.
- Slim the CLI by collapsing duplicated helpers, rewrite `CONTRIBUTING` around an issue-first flow with `npm run validate` and a pre-push hook, and add issue forms, a PR template and a troubleshooting guide.

## [0.1.8] - 2026-06-24

- Pass `--team` to Convex when `CONVEX_TEAM` is set, so `vexpo lite` and `full` stop dying on the raw `(Team:)` prompt in CI.
- Exclude `.env.convex.local` from the `create-vexpo` payload, like `.env.local` and `.env.prod`.
- Add tests for the `lite` and `full` setup engine (`runSetup`), covering the scope matrix, step ordering, `--plan` and `--dry-run`, and the failure path.
- Bring the suite to 540 tests, 391 vexpo unit, 113 template, 16 cli e2e and 20 scaffold e2e, plus the opt-in live suites.

## [0.1.7] - 2026-06-24

- Fail an EAS build that is missing `EXPO_PUBLIC_CONVEX_URL` or `EXPO_PUBLIC_CONVEX_SITE_URL`. A binary without them crashes at launch, which got the app rejected at App Review once.
- Invoke eas-cli as `npx eas-cli` everywhere. Bare `npx eas` can't resolve the binary without a local eas-cli, which turned doctor's EAS checks into false negatives.
- Report App Store Connect's real 403 cause, a missing or expired agreement, instead of always saying "key role insufficient".
- Add a gitignored `credentials/` staging dir for one-time Apple `.p8` downloads. `vexpo apple asc-key`, `jwt` and `eas-rotation-secrets` default to it.
- Write `ascAppId` into `eas.json` from a headless `asc:connect`, so CI runs aren't blocked on the interactive wizard.
- Add `vexpo submit`, a non-interactive TestFlight or App Store submit that uses the cached ASC key and runs `eas submit --latest`.
- Route the versioned `BETTER_AUTH_SECRETS` through `env push`, so rotating the auth secret doesn't sign every session out.
- Add a gitleaks pre-commit config and a CI secret-scan job, give each CI job the smallest `permissions` it needs, and pin third-party actions to commit SHAs.
- Bump the SDK 56 dep matrix (`expo` 56.0.12, `@expo/ui` 56.0.18, `expo-router` 56.2.11 and more). Fresh scaffolds pass `expo-doctor` 21/21.
- Fix stale Resend webhook comments. The management API reads the signing secret back now.
- Bring the suite to 524 tests, 377 vexpo unit, 113 template, 14 cli e2e and 20 scaffold e2e, plus the opt-in live suites.

## [0.1.6] - 2026-06-24

- Drop `execa`, `kleur`, `ora`, `prompts` and `@types/prompts` from the `vexpo` CLI. Nothing imported them since 0.1.0.
- Route every `eas` invocation through the `eas-cli.ts` helpers. Five interactive spawns and seven text-parsing calls dropped their inline duplication.
- Drop dead weight. The unused `src/index.ts` constants module, a stale `runResendRepoint` export, the template's `@vitest/ui` devDep, a bad `tsconfig` exclude, and the dead `test:all` and `test:template` scripts.
- Drop the unused `EXPO_PUBLIC_HEAD_ORIGIN` read from `app.config.ts`.
- Document `rotateKeys` in `convex/auth.ts` as a manual ops tool, not a cron. It deletes the whole JWKS with no grace period.
- Move `SECURITY.md` to the repo root and demo media to `.github/assets/`.
- Split the deep reference docs into a gitignored `.dev/`, and rewrite the READMEs in plain voice.
- Bump the template's `@ramonclaudio/vexpo` floor to track the release.
- Bring the suite to 513 tests, 366 vexpo unit, 113 template, 14 cli e2e and 20 scaffold e2e, plus the opt-in live suites.

## [0.1.5] - 2026-06-12

- Stop `doctor` reporting false warnings when `FORCE_COLOR` is set. eas-cli wrapped its output in ANSI codes and every parser missed, so `run()` forces color off for any subprocess it parses.
- Write `ascAppId` into `eas.json` on the already-connected `asc:connect` path too. The early return left doctor telling you to run a command that changed nothing.
- Add `doctor --redact` to mask identifying values with `<placeholder>` labels for screenshots and issue reports.
- Point the doctor `asc-submit-id` hint at `vexpo asc:connect`, not the nonexistent `vexpo asc`.
- Generate a random e2e password per run in the template's `e2e-tests.yml`.
- Add demo media to the READMEs, an app tour GIF, a `vexpo doctor` GIF and a light and dark screenshot strip.
- Bring the suite to 513 tests, 366 vexpo unit, 113 template, 14 cli e2e and 20 scaffold e2e, plus the opt-in live suites.

## [0.1.4] - 2026-06-12

- Run `vexpo rebrand` non-interactively with the identity flags plus `--yes`. The TTY guard fired before the flags were read.
- Sync a rebrand's bundle id into `.env.local` and Convex env. A value written by a prior `lite` shadowed the new one forever.
- Defer `asc:connect` with guidance when no ASC app record exists yet, instead of dying on "Found 0 app(s)".
- Stop `vexpo env push` stamping the accounts setup cache, which made a later `vexpo full` skip the account walkthrough.
- Route `REQUIRE_EMAIL_VERIFICATION` through `env push` so it survives a restore on a new machine.
- Default the rotate-JWT prompt to No when Apple Sign In is healthy, and report a lite-tier `.env.local` as `partial (lite)` instead of `missing`.
- Point `.env.example` at the real `npx vexpo` commands. Every `npm run setup*` script it referenced no longer exists.
- Point the doctor `asc-submit-id` hint at `vexpo asc:connect`.
- Wire the welcome screen's first-launch gate. The onboarding flow existed and nothing navigated to it.
- Fix the dev menu's "Clear Secure Storage". It deleted keys Better Auth never writes, so the session survived.
- Persist the privacy screen's Share Analytics toggle, and announce lite-mode redirects on the email auth screens.
- Match the sign-up subtitle to lite mode. It promised a verification code that never sends.
- Say why the sessions screen needs a fresh sign-in. Better Auth only lists sessions if you signed in within the last ten minutes, and the old copy blamed the connection.
- Wrap the restore-account action in a transition so the Restore button disables during the call.
- Print the stderr tail and the manual install hint when a create-vexpo install fails, and skip the initial commit when install failed or git has no identity.
- Add a 20-case scaffold e2e for create-vexpo. It checks name rewrite, dotfile restore, git init, flag variants, scoped-name rejection and payload shape.
- Add three Maestro flows against the live dev deployment. They run the full auth journey, the signed-in app tour, and account delete and restore through the Face ID gate. `e2e-tests.yml` makes up a unique test email per run.
- Fix the Maestro local-run docs. `appId` reads `MAESTRO_APP_ID`, which only EAS injects.
- Drop dead code across the CLI and template. That is unused ASC API sub-clients, `verifyOrInvalidate`, unreachable options, dead e2e fixtures, uncalled convex endpoints, unused rate buckets, `ConvexErrorView` and the stale `Material` constant.
- Rewrite the READMEs around the built-on-EAS story, and fix every doc claim the full-repo audit found drifted.
- Bring the suite to 506 tests, 359 vexpo unit, 113 template, 14 cli e2e and 20 scaffold e2e, plus the opt-in live suites.

## [0.1.3] - 2026-06-11

- Make the Apple Team id optional in `lite`. Enter at the prompt skips it, and `vexpo full` still asks when Apple provisioning needs it. `resolveTeamIdInput` has tests.
- Bump the template to the SDK 56 patch matrix (`expo` 56.0.11, `@expo/ui` 56.0.17, `expo-router` 56.2.10 and 14 more). Fresh scaffolds pass `expo-doctor` 21/21.
- Reject scoped names in `create-vexpo`. `@scope/pkg` scaffolded into a nested `@scope/` directory.
- Fix the docs to match the CLI. The README named a `vexpo setup` command that doesn't exist, and `adopt`, `convex:migrate`, `env convex-key` and `asc:connect` were missing from the reference.
- Bring the suite to 480 tests, 353 vexpo unit, 113 template and 14 e2e.

## [0.1.2] - 2026-06-10

- Pin the template's `convex` to `~1.40.0`. `^1.40.0` floated to 1.41.0, whose new `transactionLimits` param breaks the `convex/http.ts` typecheck against `@convex-dev/resend@0.2.4`. Widen it back once resend accepts 1.41.

## [0.1.1] - 2026-06-10

Scope narrowed to 0 to 1. Every command must help an empty directory reach a first shipped iOS app. Post-launch ops are out.

- Scale template typography with native iOS Dynamic Type through `textStyle` on the `font` modifier (upstream `expo/expo#46007`).
- Cap Dynamic Type with `dynamicTypeSize` on the seven controls that clip instead of wrapping (upstream `expo/expo#46540`, shipped in `@expo/ui` 56.0.16). SF Symbols sized in JS get a 1.6x cap until `expo/expo#46714` lands.
- Hide 30 decorative SF Symbols and skeleton placeholders from VoiceOver with `accessibilityHidden(true)` (upstream `expo/expo#46579`, shipped in `@expo/ui` 56.0.16).
- Grow buttons and the profile card with Dynamic Type. Fixed heights become `minHeight`, so oversized text wraps instead of clipping.
- Scale the Sign in with Apple button with Dynamic Type, extracted to a shared `AppleButton`.
- Render the Preferences and not-found nav titles, the FAQ disclosure header and the error-boundary button in Geist.
- Pass an Apple HIG accessibility audit, with 44pt tap targets, WCAG AA contrast for the status tokens plus a new `warning` token, VoiceOver labels on progress indicators, native press and focus on the avatar controls, and safe-area insets on the error screen.
- Tag the testable surface with stable `testID`s for Maestro and XCUITest, which `@expo/ui` maps to `accessibilityIdentifier` (upstream `expo/expo#46556`). 189 unique ids plus 39 per-item dynamic ones. Ten content and state wrappers forward a `testID` prop. expo-router's native nav-config components can't take an id.
- Drop the optional profile-photo upload from the sign-up form. Set a photo from the profile editor after signing in.
- Add App Attest device attestation via `@expo/app-integrity`, verified server-side in Convex.
- Add account soft-delete with a 30-day grace window, a restore-or-confirm screen on next sign-in, and Apple Sign In token revocation on delete.
- Add the server-side push sender in Convex and push-token cleanup on sign-out and delete.
- Code-sign OTA updates end to end, with the cert from `npm run updates:gen-cert`.
- Add `adopt`, which finishes a project created by `eas integrations:convex:connect` on the existing dev deployment.
- Add `convex:migrate`, which copies server-side Convex env from another deployment onto the current one.
- Add `env convex-key`, which syncs the Convex deploy key and deployment selector to EAS env.
- Add `asc:privacy` and `asc:accessibility` show and lint for the nutrition labels Apple requires before review.
- Add `asc:connect`, which links the EAS project to its App Store Connect app so `eas submit` resolves the app from the bundle id.
- Drop `reviews`, `sandbox`, `asc:version` and `asc:submissions`. All are post-launch ops.
- Drop `testflight remove` and the beta-group `--public-link` options.
- Drop the `doctor` reviews-answered check and about 60 lines of unused TestFlight lib.
- Switch the template's `pr-preview`, Maestro E2E and `deploy-production` workflows to manual `workflow_dispatch`, so a merge to `main` can't build and ship by surprise.
- Fix the `doctor` resend webhook check to flag the wrong-account case.
- Drop dead `$schema` refs from `privacy.config.json` and `accessibility.config.json`.
- Drop the template's `package-lock.json` from the create-vexpo tarball. The committed lock froze `@ramonclaudio/vexpo` at the previous release.
- Ship the template's `.npmrc` as `_npmrc` and restore it at scaffold time, since npm strips dotfiles from tarballs.
- Update the SDK 56 dependency set, with `expo` 56.0.9, `@expo/ui` 56.0.16, `better-auth` and `@better-auth/expo` 1.6.16, `@convex-dev/better-auth` 0.12.3, and the dev toolchain. `convex` holds at 1.40.0 because 1.41.0 breaks `@convex-dev/resend` 0.2.4's types. The React Native packages stay on the SDK 56 native matrix.
- Bump the CLI's `commander` to 15 and the root dev tooling (`oxlint` 1.68.0, `oxfmt` 0.54.0).
- Bump CI to `actions/checkout@v6`, `actions/setup-node@v6`, `softprops/action-gh-release@v3` and Node 22.
- Bring the suite to 475 tests, 348 vexpo unit, 113 template and 14 e2e.

## [0.1.0] - 2026-05-11

First public release.

- Ship `@ramonclaudio/create-vexpo@0.1.0`, the npm scaffolder. `npm create @ramonclaudio/vexpo@latest my-app` copies the template, rewrites `package.json`, runs install and inits git.
- Ship `@ramonclaudio/vexpo@0.1.0`, the operational CLI. `lite` and `full` setup, `doctor` for drift detection, the `apple` commands for Sign In with Apple, the App Store Connect endpoints `eas-cli` doesn't expose, and `env push` for multi-destination env sync.
- Ship `templates/default/`, a production-ready Expo SDK 56, Convex, Better Auth and Resend iOS app. Native SwiftUI via `@expo/ui/swift-ui`, Apple Sign In, APNs push, Universal Links, profile and sessions, an HMAC-verified webhook factory, and 10 EAS Workflows.
- Start at 277 tests, 238 vexpo unit, 29 template and 10 e2e.

See [`README.md`](./README.md) for the feature list.

[Unreleased]: https://github.com/ramonclaudio/vexpo/compare/v0.10.0...HEAD
[0.10.0]: https://github.com/ramonclaudio/vexpo/compare/v0.8.2...v0.10.0
[0.8.2]: https://github.com/ramonclaudio/vexpo/compare/v0.8.1...v0.8.2
[0.8.1]: https://github.com/ramonclaudio/vexpo/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/ramonclaudio/vexpo/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/ramonclaudio/vexpo/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.6.0
[0.5.0]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.5.0
[0.4.0]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.4.0
[0.3.3]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.3.3
[0.3.2]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.3.2
[0.3.1]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.3.1
[0.3.0]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.3.0
[0.2.3]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.2.3
[0.2.2]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.2.2
[0.2.1]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.2.1
[0.2.0]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.2.0
[0.1.11]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.11
[0.1.10]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.10
[0.1.9]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.9
[0.1.8]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.8
[0.1.7]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.7
[0.1.6]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.6
[0.1.5]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.5
[0.1.4]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.4
[0.1.3]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.3
[0.1.2]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.2
[0.1.1]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.1
[0.1.0]: https://github.com/ramonclaudio/vexpo/releases/tag/v0.1.0

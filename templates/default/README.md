# vexpo

I work on Expo a lot, and I wanted to make it simple for anyone to get started with it. So I took the stack I thought made the most sense and made vexpo, to help people get their apps on the App Store as fast as possible without having to redo everything every time. Now my friends and family have their own apps, wired up with everything I learned along the way.

The app, the backend, sign-in, email and shipping to TestFlight already work together, so you just add your own accounts and keys. It's for iPhone and iPad, and the screens are all native SwiftUI.

<img alt="The sign-in screen, the profile, Settings in dark mode and the widget on an iPhone" src="https://raw.githubusercontent.com/ramonclaudio/vexpo/main/.github/screens.webp">

## What you get

### The app

You write it in TypeScript with [Expo](https://expo.dev), and what people see is native.

| Part | Made with |
| --- | --- |
| Native SwiftUI screens | [Expo UI](https://docs.expo.dev/versions/v59.0.0/sdk/ui/swift-ui/) |
| Tabs, and a sidebar on iPad | [Expo Router native tabs](https://docs.expo.dev/router/advanced/native-tabs/) |
| Liquid Glass | [`expo-glass-effect`](https://docs.expo.dev/versions/v59.0.0/sdk/glass-effect/) |
| A widget for the Home Screen and Lock Screen | [`expo-widgets`](https://docs.expo.dev/versions/v59.0.0/sdk/widgets/) |

### The backend

[Convex](https://convex.dev) is your database and your server code. It's all TypeScript in the `convex` folder, and when your data changes, every screen that shows it updates on its own.

| Part | Where it is |
| --- | --- |
| Your tables | `convex/schema.ts` |
| Queries and mutations that already know who's signed in | `convex/functions.ts` |
| File storage, which the profile photos use | `convex/http.ts` |
| Daily jobs that clean up old guest and deleted accounts | `convex/crons.ts` |
| Rate limits | `convex/rateLimit.ts` |

### Accounts

[Better Auth](https://better-auth.com) handles them, and it runs inside your Convex backend, so your users are in your own database.

- Sign-in with a password, an email code, a passkey, Apple or a guest account
- Two-factor with an authenticator app and backup codes
- A list of the devices someone is signed in on, so they can sign one out
- Guests keep their photo and bio when they create an account
- People can delete their account, and they get 30 days to change their mind

### Emails

[Resend](https://resend.com) sends the sign-in codes, email checks, password resets and email changes. The first three have a button that opens your app with the code already filled in.

### Shipping

[Expo Services](https://docs.expo.dev/eas/) get your app to people, and you run them with the `eas` command.

| Service | What it does here |
| --- | --- |
| [Expo Workflows](https://docs.expo.dev/eas/workflows/introduction/) | Runs the whole release for you |
| [Expo Build](https://docs.expo.dev/build/introduction/) | Builds and signs the app, so your Mac doesn't have to |
| [Expo Submit](https://docs.expo.dev/deploy/submit-to-app-stores/) | Uploads it to TestFlight |
| [Expo Update](https://docs.expo.dev/eas-update/introduction/) | Sends changes to phones without App Store review |
| [Expo Observe](https://docs.expo.dev/eas/observe/introduction/) | Shows you speed, errors, crashes and freezes |
| [Expo Metadata](https://docs.expo.dev/eas/metadata/) | Sends your App Store text to Apple |
| [Expo Simulators](https://docs.expo.dev/eas/simulators/introduction/) | Opens a pull request in your browser, if you add [that workflow](#more-workflows) |

## What you need

- A Mac with Xcode 26.4 or newer
- Node 22 (22.13 or newer), Node 24 (24.3 or newer), or Node 26 or newer
- An Apple Developer account
- A [Convex](https://convex.dev) account
- An [Expo](https://expo.dev) account once you're ready for TestFlight
- A [Resend](https://resend.com) account once you want to send real emails

Convex, Expo and Resend all have a free plan you can start on.

## Quick start

1. Create the app.

   ```bash
   npx create-expo-app my-app --template @ramonclaudio/vexpo
   cd my-app
   ```

2. Open `app.json` and add your bundle ID and team ID inside `expo`.

   ```json
   "ios": { "bundleIdentifier": "com.yourcompany.myapp", "appleTeamId": "ABCDE12345" }
   ```

   The bundle ID is just a unique name for your app. You'll find your team ID in your [Apple Developer account](https://developer.apple.com/account) under **Membership details**.

3. Open Xcode and sign in to that same team. The app uses Sign in with Apple, so it has to be signed even for the simulator.

4. Start the backend and leave this terminal open.

   ```bash
   npx convex dev
   ```

   The first time, it asks if you want to log in. Pick **Login or create an account** and then create a new project. That gives you your own dev backend, separate from the production one you'll set up later.

5. Open a second terminal and give the backend its settings.

   ```bash
   npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   npx convex env set APP_BUNDLE_ID com.yourcompany.myapp.dev
   npx convex env set APPLE_TEAM_ID ABCDE12345
   ```

   Swap in your own IDs, but keep the `.dev` at the end of the bundle ID, since that's what the dev version of your app uses.

6. Run the app.

   ```bash
   npm run ios
   ```

That's it. The app opens on the simulator at the sign-in screen, and you can create an account.

It can't send email yet, so new accounts just work without an email check. Email codes, password reset and email change stay hidden until you [set up email](#email-with-resend).

From here you can [build your first feature](#build-your-first-feature), [set up email](#email-with-resend) or [send it to TestFlight](#ship-it).

## Build your first feature

Say you want everyone to have their own list of notes. That's a table, some server code and a screen.

<img alt="Tapping Add a note on the Home screen, then a second note from another device showing up on its own" src="https://raw.githubusercontent.com/ramonclaudio/vexpo/main/.github/first-feature.webp" width="300">

1. Add a table in `convex/schema.ts`, right after `users`.

   ```ts
   notes: defineTable({
     userId: v.id("users"),
     text: v.string(),
   }).index("by_userId", ["userId"]),
   ```

2. Make a new file called `convex/notes.ts` for the server code.

   ```ts
   import { v } from "convex/values";

   import { authMutation, optionalAuthQuery } from "./functions";

   export const list = optionalAuthQuery({
     args: {},
     handler: async (ctx) => {
       const user = ctx.user;
       if (!user) return [];
       return await ctx.db
         .query("notes")
         .withIndex("by_userId", (q) => q.eq("userId", user._id))
         .order("desc")
         .take(50);
     },
   });

   export const add = authMutation({
     args: { text: v.string() },
     handler: async (ctx, { text }) => {
       await ctx.db.insert("notes", { userId: ctx.user._id, text });
     },
   });
   ```

   `ctx.user` is whoever is signed in, so everyone only gets their own notes. If `npx convex dev` is running, this is live as soon as you save.

3. Show the notes on the Home screen, which is `src/app/(app)/(tabs)/(home)/index.tsx`. Add these imports.

   ```tsx
   import { useMutation, useQuery } from "convex/react";

   import { ProminentButton } from "@/components/ui/capsule-button";
   import { api } from "@/convex/_generated/api";
   ```

   Then add these two lines at the top of `HomeScreen`.

   ```tsx
   const notes = useQuery(api.notes.list);
   const addNote = useMutation(api.notes.add);
   ```

   And swap `ContentUnavailable` for a button and the list.

   ```tsx
   <ProminentButton label="Add a note" onPress={() => void addNote({ text: "My first note" })} />
   {notes?.map((note) => (
     <Text key={note._id}>{note.text}</Text>
   ))}
   ```

   Tap the button and the note shows up. You didn't have to refresh anything, because `useQuery` keeps the list up to date, even when the note was added on another device.

4. Decide what happens to the notes when the account changes. To delete them with the account, add this at the top of `deleteAppUser` in `convex/auth.ts`.

   ```ts
   const notes = await ctx.db
     .query("notes")
     .withIndex("by_userId", (q) => q.eq("userId", user._id))
     .collect();
   for (const note of notes) await ctx.db.delete("notes", note._id);
   ```

   And to let guests keep theirs when they create an account, add this at the end of `mergeGuestData` in `convex/users.ts`, right before it returns.

   ```ts
   const notes = await ctx.db
     .query("notes")
     .withIndex("by_userId", (q) => q.eq("userId", guest._id))
     .collect();
   for (const note of notes) await ctx.db.patch("notes", note._id, { userId: target._id });
   ```

Before you ship something like this, give the text a maximum length and a rate limit. `updateProfile` in `convex/users.ts` does both, so you can copy it from there.

## Make it yours

The name comes from `app.json`, but the icon, the logo and the intro are still vexpo's. Swap these before you send your app to anyone.

| What | Where |
| --- | --- |
| The name people see | `name` in `app.json` |
| The app icon | `assets/vexpo.icon`, which opens in [Icon Composer](https://developer.apple.com/icon-composer/), and `assets/icon.png` |
| The logo on the sign-in screen and the intro | `assets/brand-icon-light.png` and `assets/brand-icon-dark.png` |
| The splash screen | `assets/splash-image-light.png` and `assets/splash-image-dark.png` |
| The colors | `src/constants/theme.ts` |
| The intro | `STEPS` in `src/app/(app)/welcome.tsx` |
| The questions on the Help screen | `FAQ_ITEMS` in `src/app/(app)/help.tsx` |
| The support email and links | `extra.support` in `app.json` |
| The privacy screen | `src/app/(app)/privacy.tsx` |
| The emails | `convex/email.ts` |
| The widget | `src/widgets/status-widget.tsx` |

The name, the icon and the splash screen are part of the native app, so run `npm run prebuild` and then `npm run ios` after you change one of those.

## Work on your app

Run `npm start`, edit a file in `src/` and the app updates on the simulator. If you're changing anything in `convex/`, keep `npx convex dev` running too so your changes get pushed.

| If you want to | Run this |
| --- | --- |
| Start the app again | `npm start` |
| Add a package | `npx expo install <package>` |
| Rebuild after you add a package with native code | `npm run ios` |
| Run the app on your iPhone | `npm run ios -- --device` |
| Check your code before you push | `npm run check` |
| Check your packages | `npx expo-doctor` |
| Fix package versions | `npx expo install --fix` |
| Find a dev server you forgot about | `npx expo command:ps --active` |

To run it on your iPhone, plug it in and turn on [Developer Mode](https://docs.expo.dev/guides/ios-developer-mode/) first.

The developer menu doesn't pop up on its own, so your app opens the way it would for anyone else. When you want it, shake your phone, or press Cmd+D in the simulator.

I'd stick with `npm start` and `npm run ios` instead of running `npx expo start` or `npx expo run:ios` yourself. They give your test app its own name and bundle ID, so it can sit on your phone right next to the App Store one.

If you'd rather build from Xcode, run `npm run prebuild` first any time you add or remove a package with native code. And if you add a package that only works with CocoaPods, set `useCocoaPods` to `true` in `app.config.ts` and run `npm run prebuild -- --clean`.

### See the app from the terminal

These use [Maestro](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli) to tap through the app for you, so you'll need that installed. Keep `npm start` running and the simulator open.

```bash
npm run drive -- seed
npm run drive -- sign-in
npm run drive -- open /settings --shot settings.png
```

The first one creates a test account, the second one signs in with it, and the third one opens a screen and saves a screenshot.

### Use a coding agent

If you use Claude Code, this adds Expo's skills and their MCP server.

```bash
claude plugin install expo@claude-plugins-official --scope project
```

For anything else, Expo has a page on [AI agents](https://docs.expo.dev/agents/).

Convex has its own files for coding agents too. They're off here because they add about 30 skills to your project and a section to your `AGENTS.md`. This turns them on.

```bash
npx convex ai-files enable
```

## Email with Resend

1. Add your domain in [Resend](https://resend.com) and verify it. I'd use a subdomain like `mail.yourdomain.com`, which is what Resend suggests too.
2. Create an API key with **Sending access** for just that domain.
3. Add a webhook, so your backend knows what happened to each email.
   - The URL is your Convex site URL with `/resend-webhook` at the end. You'll find the site URL in `.env.local` as `EXPO_PUBLIC_CONVEX_SITE_URL`.
   - The events you need are `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained` and `email.failed`.
4. Leave open tracking and click tracking off, because click tracking rewrites the links in your emails.
5. Give the settings to your backend.

   ```bash
   npx convex env set RESEND_API_KEY re_...
   npx convex env set RESEND_WEBHOOK_SECRET whsec_...
   npx convex env set EMAIL_FROM "hello@mail.yourdomain.com"
   npx convex env set RESEND_TEST_MODE false
   npx convex env set REQUIRE_EMAIL_VERIFICATION true
   ```

Production has its own site URL. When you get there, add a second webhook for it and run the same commands with `--prod` and the new webhook's secret. Resend's free plan only has one webhook, so if you're on that one, point it at production when you launch.

## Sign in with Apple

1. Do steps 1 and 2 of [Ship it](#ship-it) first, since they turn on Sign in with Apple for your app.
2. Go to [Keys](https://developer.apple.com/account/resources/authkeys/list) in your Apple Developer account and create a key for Sign in with Apple.
3. Download the `.p8` file and put it in `credentials/`. Git ignores the keys you put in there, so they won't get committed.
4. Run this, and swap `<key id>` for the ID in the file name.

   ```bash
   ROTATE_ENVIRONMENT=development APPLE_KEY_ID=<key id> APPLE_SIGN_IN_KEY=credentials/AuthKey_<key id>.p8 node scripts/rotate-apple-secret.mjs
   ```

That takes care of your dev backend. **The secret only lasts 180 days**, so you'll have to run it again before then.

### Sign in with Apple in production

Once you've done steps 1 to 6 of [Ship it](#ship-it), give Expo your key and run the workflow.

```bash
npx eas-cli@latest env:set --environment production --environment development --name APPLE_KEY_ID --value <key id> --visibility plaintext
npx eas-cli@latest env:set --environment production --environment development --name APPLE_SIGN_IN_KEY --type file --value credentials/AuthKey_<key id>.p8 --visibility secret
npx eas-cli@latest workflow:run .eas/workflows/rotate-apple-secret.yml -F environment=production
```

If you're on a paid Expo plan, it can do this on a schedule so you don't have to remember. Just add this under `on:` in `rotate-apple-secret.yml`.

```yaml
  schedule:
    - cron: '0 9 1 */5 *'
```

## Ship it

You only do steps 1 to 6 once. After that, step 7 is all you need.

1. Connect the project to Expo.

   ```bash
   npx eas-cli@latest init
   ```

2. Set up signing, and sign in with your Apple ID when it asks.

   ```bash
   npx eas-cli@latest credentials:configure-build -p ios -e production
   ```

   This also turns on Sign in with Apple and creates the App Group, which is how the widget gets its data from the app. If you'd rather use an API key than your Apple ID, you'll have to [create the App Group yourself](#create-the-app-group-yourself).

3. Give Expo a key so it can upload your app.

   ```bash
   npx eas-cli@latest credentials -p ios
   ```

   Pick **App Store Connect: Manage your API Key** and then **Set up your project to use an API Key for Expo Submit**. Use a Team key, because an individual one can upload your app but it won't work for the App Store Connect workflows.

4. Create the app in [App Store Connect](https://appstoreconnect.apple.com/apps). Click the plus button, then **New App**, and use your bundle ID without the `.dev`. Then copy the Apple ID from **App Information** into `eas.json`.

   ```json
   "submit": { "production": { "ios": { "ascAppId": "1234567890", "metadataPath": "./store.config.json" } } }
   ```

5. Create your production backend, which is the one your users will be on.

   ```bash
   npx convex deploy
   npx convex env set --prod BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   npx convex env set --prod APP_BUNDLE_ID com.yourcompany.myapp
   npx convex env set --prod APPLE_TEAM_ID ABCDE12345
   ```

   There's no `.dev` on the bundle ID this time. If you want email in production too, follow the end of [Email with Resend](#email-with-resend).

6. Tell Expo where both backends are. Swap `<prod>` and `<dev>` for the names in your Convex URLs.

   ```bash
   npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_CONVEX_URL --value https://<prod>.convex.cloud --visibility plaintext
   npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_CONVEX_SITE_URL --value https://<prod>.convex.site --visibility plaintext
   npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_CONVEX_URL --value https://<dev>.convex.cloud --visibility plaintext
   npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_CONVEX_SITE_URL --value https://<dev>.convex.site --visibility plaintext
   npx eas-cli@latest env:set --environment production --name CONVEX_DEPLOY_KEY --value "$(npx convex deployment token create expo-workflows --prod)" --visibility secret
   npx eas-cli@latest env:set --environment development --name CONVEX_DEPLOY_KEY --value "$(npx convex deployment token create expo-workflows --deployment dev)" --visibility secret
   ```

7. Push to GitHub and deploy.

   ```bash
   git push
   npx eas-cli@latest workflow:run .eas/workflows/deploy.yml --ref main
   ```

### What a deploy does

It deploys your backend first. Then it checks if the native part of your app matches a build you already have. If it doesn't, Expo makes a new build and uploads it to TestFlight. If it does, your change goes out as an update, and the app downloads it the next time it opens. If anything fails along the way, you get an email.

If you want it to deploy every time you push to `main`, [connect your GitHub repo](https://docs.expo.dev/eas/workflows/get-started/#automate-workflows-with-github-events). When you want to push without deploying, put `[eas skip]` in the commit message.

If your project is in an Expo organization, add your username to `usernames` in `deploy.yml`, otherwise you won't get that email. Same goes for `app-review.yml` if you add it.

### After your first deploy

| If you want to | Do this |
| --- | --- |
| Release a new App Store version | Change `version` in `app.json`. Then run `npx eas-cli@latest build -p ios -e production --auto-submit`. |
| Undo a bad update | Run `npx eas-cli@latest update:rollback` ([how it works](https://docs.expo.dev/eas-update/rollbacks/)). |
| Retry a failed deploy | Open the run on expo.dev and [rerun the failed jobs](https://docs.expo.dev/eas/workflows/manage-workflow-runs/). |
| Find out why a job fails | Add `--ssh` to `workflow:run` to [open a terminal in the job](https://docs.expo.dev/eas/workflows/debug-with-ssh/). |
| Find out why Expo made a new build | Run `npx eas-cli@latest fingerprint:compare`. |
| Control who can change production | [Protect the `production` channel](https://docs.expo.dev/eas/protected-resources/). If you deploy from GitHub, give Expo's GitHub App the Release Manager role too. |

For a new App Store version, always start the build yourself. If you only change `version` and push, it goes out as an update instead of a new build.

### Create the App Group yourself

You only need this if you didn't sign in with your Apple ID in step 2.

1. Create the group `group.<your bundle id>` in [App Groups](https://developer.apple.com/account/resources/identifiers/list/applicationGroup).
2. Turn it on for your app's identifier.
3. Turn it on for `<your bundle id>.ExpoWidgetsTarget` too.

## More workflows

A workflow is just a list of steps that Expo runs for you. Your app comes with `deploy.yml` and `rotate-apple-secret.yml`, and there are seven more in the vexpo repo that you can add if you want them.

| File | What it does | When it starts | What it needs |
| --- | --- | --- | --- |
| `checks.yml` | Checks your code and runs the tests | Pull request | GitHub |
| `pr-update.yml` | Adds a QR code that opens the pull request in your test app | Pull request | GitHub, a development build |
| `pr-preview.yml` | Adds a link that opens the pull request in a browser, and runs the Maestro tests | `preview` label | GitHub, a paid plan |
| `development-builds.yml` | Builds the test app for the simulator and for iPhones | You start it | |
| `testflight-feedback.yml` | Shows feedback and crashes from TestFlight | New feedback | App Store Connect |
| `app-review.yml` | Emails you the result of App Review | Apple's answer | App Store Connect |
| `observe-new-error.yml` | Shows each new error that stops the app | New error | GitHub |

To add one, swap `<file>` for its name.

```bash
curl -fsSL --create-dirs -o .eas/workflows/<file> https://raw.githubusercontent.com/ramonclaudio/vexpo/main/workflows/<file>
```

For the ones that need App Store Connect, run `npx eas-cli@latest integrations:asc:connect` to connect it. And if you want to start a workflow yourself, it's `npx eas-cli@latest workflow:run .eas/workflows/<file>`.

Expo's Free plan has a monthly limit on builds and updates. The paid plans raise that and add schedules and browser previews, and [Expo's pricing page](https://expo.dev/pricing) has the details.

## Account security

- **Leaked passwords** get refused when someone signs up, changes their password or resets it. The app checks with [Have I Been Pwned](https://haveibeenpwned.com/API/v3#PwnedPasswords) and never sends them the password. The catch is that if their service is down, all three stop working until it's back. If you don't want that, remove `haveIBeenPwned` from `convex/auth.ts`.
- **Two-factor** is in Profile for anyone with a password. After the password, the app asks for a code from their authenticator app, and they get backup codes too. Email codes, Apple and passkeys skip that second step.
- **Passkeys** only work on the domain they were made on. If you want your own domain for Convex, set it up before you launch, because changing it later breaks the passkeys people already have.

To test passkeys on an iPhone with a development build, go to Settings, then Developer, and turn on **Associated Domains Development**.

## App Store

I put together a list of the App Store Connect settings you only have to do once, and it's in [`app-store/README.md`](app-store/README.md).

Your App Store text goes in `store.config.json`, and you can copy `store.config.example.json` to start. Once Apple has processed your first build, this sends it over.

```bash
npx eas-cli@latest metadata:push
```

## Good to know

- If you make a Release build on your Mac, it still talks to your dev backend. Builds from Expo use the URLs from step 6 of [Ship it](#ship-it).
- `npx eas-cli@latest env:pull` replaces your `.env.local`, so add `--path <other file>` if you want to keep it.
- You can open a screen from a link with `npx uri-scheme open "my-appdev://settings" --ios`. Swap `my-app` for the `slug` in your `app.json`.
- The Maestro tests need a Release build, so run `npx expo run:ios --configuration Release` first and then `maestro test -e MAESTRO_APP_ID=<bundle id> .maestro`.
- When you move to a new Expo SDK, compare `fingerprint.config.js` with the `balanced` preset in `@expo/fingerprint`. It's a copy of that preset with `ExpoConfigExtraSection` added.

vexpo is my own independent project. It isn't made, maintained or endorsed by Expo.

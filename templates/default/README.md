# vexpo

I work on Expo a lot, and I wanted to make it simple for anyone to get started with it. So I took the stack I thought made the most sense and made vexpo, to help people get their apps in the app stores as fast as possible without having to redo everything every time. Now my friends and family have their own apps, wired up with everything I learned along the way.

All you need is a vision, because everything else is already wired up. The app, the backend, sign-in, email and shipping work together from the start, so you just add your own accounts and keys and build the part that's yours.

It's one app for iPhone, iPad and Android, and the UI is native on all three. You write a screen once with [Expo UI](https://docs.expo.dev/versions/v59.0.0/sdk/ui/universal/), and it's SwiftUI on iPhone and iPad and Jetpack Compose on Android.

<img alt="The sign-in screen and Settings in dark mode, each on an iPhone and on an Android phone" src="https://raw.githubusercontent.com/ramonclaudio/vexpo/main/.github/screens.webp">

## What you get

### The app

You write it in TypeScript with [Expo](https://expo.dev), and what people see is native.

| Part | Made with |
| --- | --- |
| Native screens, SwiftUI on iPhone and iPad and Jetpack Compose on Android | [Expo UI](https://docs.expo.dev/versions/v59.0.0/sdk/ui/universal/) |
| Tabs, and a sidebar on iPad | [Expo Router native tabs](https://docs.expo.dev/router/advanced/native-tabs/) |
| Liquid Glass on iPhone and iPad | [Expo UI](https://docs.expo.dev/versions/v59.0.0/sdk/ui/swift-ui/modifiers/) |
| A widget for the Home Screen, and the Lock Screen on iPhone | [`expo-widgets`](https://docs.expo.dev/versions/v59.0.0/sdk/widgets/) |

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
- An alert on your phone when your account signs in somewhere else, once you [set up push notifications](#push-notifications)

### Emails

[Resend](https://resend.com) sends the sign-in codes, email checks, password resets and email changes. The first three have a button that opens your app with the code already filled in.

### Shipping

[Expo Services](https://docs.expo.dev/eas/) get your app to people, and you run them with the `eas` command.

| Service | What it does here |
| --- | --- |
| [Expo Workflows](https://docs.expo.dev/eas/workflows/introduction/) | Runs the whole release for you |
| [Expo Build](https://docs.expo.dev/build/introduction/) | Builds and signs the app, so your Mac doesn't have to |
| [Expo Submit](https://docs.expo.dev/deploy/submit-to-app-stores/) | Uploads it to TestFlight and Google Play |
| [Expo Update](https://docs.expo.dev/eas-update/introduction/) | Sends changes to phones without App Store review |
| [Expo Observe](https://docs.expo.dev/eas/observe/introduction/) | Shows you how fast your app is for real people, what went wrong for them, and the feedback they send from the Help screen |
| [Expo Insights](https://docs.expo.dev/eas-insights/introduction/) | Shows how many people use your app and which version they're on, from the update checks it already makes |
| [Expo Hosting](https://docs.expo.dev/eas/hosting/introduction/) | Puts your support, privacy and account deletion pages online |
| [Expo Metadata](https://docs.expo.dev/eas/metadata/) | Sends your App Store text to Apple |
| [Expo Simulators](https://docs.expo.dev/eas/simulators/introduction/) | Opens a pull request in your browser, if you add [that workflow](#more-workflows) |

## What you need

- A Mac with Xcode 26.4 or newer
- Node 22 (22.13 or newer), Node 24 (24.3 or newer), or Node 26 or newer
- A paid [Apple Developer Program](https://developer.apple.com/programs/) membership
- [Android Studio](https://docs.expo.dev/get-started/set-up-your-environment/) if you want your app on Android, and a Google Play developer account once you're ready to put it there
- A [Convex](https://convex.dev) account
- An [Expo](https://expo.dev) account once you're ready for TestFlight or Google Play
- A [Resend](https://resend.com) account once you want to send real emails

## Quick start

1. Create the app. This version is on SDK 59, which is still a beta, so it's under the `next` tag for now.

   ```bash
   npx create-expo-app my-app --template @ramonclaudio/vexpo@next
   cd my-app
   ```

2. Open `app.json` and add your app's IDs. There's already an `ios` part in there, so change it to look like this and add `android` right after it.

   ```json
   "ios": {
     "bundleIdentifier": "com.yourcompany.myapp",
     "appleTeamId": "ABCDE12345",
     "useCocoaPods": false
   },
   "android": { "package": "com.yourcompany.myapp" },
   ```

   The bundle ID is just a unique name for your app, and Android calls it a package name. You can use the same one for both. You'll find your team ID in your [Apple Developer account](https://developer.apple.com/account) under **Membership details**.

3. Open Xcode and sign in to that same team. The app uses Sign in with Apple, so it has to be signed even for the simulator.

4. Start the backend and leave this terminal open.

   ```bash
   npx convex dev
   ```

   The first time, it asks if you want to log in. Pick **Login or create an account** and then create a new project. That gives you your own dev backend, separate from the production one you'll set up later.

5. Open a second terminal and give the backend its settings.

   ```bash
   npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   npx convex env set APP_BUNDLE_ID com.yourcompany.myapp
   npx convex env set APPLE_TEAM_ID ABCDE12345
   ```

   Swap in your own IDs, the same ones you put in `app.json`.

6. Run the app on the iPhone simulator, the Android emulator or both.

   ```bash
   npm run ios
   npm run android
   ```

That's it. The app opens at the sign-in screen, and you can create an account.

It can't send email yet, so new accounts just work without an email check. Email codes, password reset and email change stay hidden until you [set up email](#email-with-resend).

From here you can [build your first feature](#build-your-first-feature), [set up email](#email-with-resend) or [ship it](#ship-it).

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
     <Text key={note._id} size={16}>
       {note.text}
     </Text>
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
| The app icon on Android | `assets/adaptive-icon.png`, `assets/adaptive-icon-background.png` and `assets/adaptive-icon-monochrome.png` |
| The logo on the sign-in screen and the intro | `assets/brand-icon-light.png` and `assets/brand-icon-dark.png` |
| The splash screen | `assets/splash-image-light.png` and `assets/splash-image-dark.png` |
| The colors | `src/constants/theme.ts` |
| The intro | `STEPS` in `src/app/(app)/welcome.tsx` |
| The questions on the Help screen | `FAQ_ITEMS` in `src/app/(app)/help.tsx`. The answers about email links, changing your email and Forgot password only work once you [set up email](#email-with-resend) |
| The support email and links | `extra.support` in `app.json` |
| The support, privacy and account deletion pages | The `website` folder |
| The icon on Android notifications | `assets/notification-icon.png`, which has to be white on a transparent background |
| The privacy screen | `src/app/(app)/privacy.tsx` |
| The emails | `convex/email.ts` |
| The widget | `src/widgets/status-widget.tsx`, and `src/widgets/status-widget.android.tsx` for Android |

The name, the icon and the splash screen are part of the native app, so run `npx expo prebuild` and then `npm run ios` or `npm run android` after you change one of those.

## Work on your app

Run `npm start`, edit a file in `src/` and the app updates on every device you have it open on. If you're changing anything in `convex/`, keep `npx convex dev` running too so your changes get pushed.

| If you want to | Run this |
| --- | --- |
| Start the app again | `npm start` |
| Add a package | `npx expo install <package>` |
| Rebuild after you add a package with native code | `npx expo prebuild`, then `npm run ios` or `npm run android` |
| Run the app on your own phone | `npm run ios -- --device` or `npm run android -- --device` |
| Check your code before you push | `npm run check` |
| Check your packages | `npx expo-doctor` |
| Fix package versions | `npx expo install --fix` |
| Find a dev server you forgot about | `npx expo command:ps --active` |

To run it on your iPhone, plug it in and turn on [Developer Mode](https://docs.expo.dev/guides/ios-developer-mode/) first. On an Android phone it's [USB debugging](https://developer.android.com/studio/debug/dev-options#Enable-debugging).

The developer menu doesn't pop up on its own, so your app opens the way it would for anyone else. When you want it, shake your phone, or press Cmd+D in the simulator and Cmd+M in the Android emulator.

These are Expo's normal commands, so anything you read in [Expo's docs](https://docs.expo.dev) works here too.

The app you run from your Mac has the same ID as the one in the store, so on your phone it replaces it. If you want to keep both once your app is live, Expo has [a guide for that](https://docs.expo.dev/build-reference/variants/).

vexpo doesn't use Reanimated or Gesture Handler, so they're left out of your app to keep it small. If you want one of them, add it with `npx expo install` like any other package and build the app again.

React Native's own GIF and WebP support is off on Android for the same reason, because every picture here goes through `expo-image` and that has its own. If you want to show those with the `Image` from `react-native`, set `gifEnabled` and `webpEnabled` to `true` in `app.config.ts`.

If you'd rather build from Xcode, run `npx expo prebuild` first any time you add or remove a package with native code. And if you add a package that only works with CocoaPods, set `useCocoaPods` to `true` in `app.json` and run `npx expo prebuild`.

### iPhone and Android

You write a screen once with the components in `src/components/ui`, which are made from Expo UI's universal components, and each phone draws its own native version. When the two need different code, the Android one is in a file that ends in `.android.tsx` right next to the iPhone one, so your screens don't have to know about it.

Icons use Apple's names, and `src/constants/material-icons.ts` says which Android icon goes with each one. If you use a new icon, add it there too. The tabs are the one exception. On Android they use the images in `assets/tab-icons`, so the app doesn't need another package just for those.

Sign in with Apple only shows up on iPhone and iPad. On Android, people sign in with a password, an email code, a passkey or as a guest. The widget is always dark on Android too, because Expo's widgets can't switch between light and dark there yet. And the app hides personal details in the app switcher on iPhone, but not on Android, because Expo's way of doing it there also blocks screenshots.

### See the app from the terminal

These use [Maestro](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli) to tap through the app for you, so you'll need that installed. Keep `npm start` running and a simulator or an emulator open.

```bash
npm run drive -- seed
npm run drive -- sign-in
npm run drive -- open /settings --shot settings.png
```

The first one creates a test account, the second one signs in with it, and the third one opens a screen and saves a screenshot.

### Open a build without the terminal

[Expo Orbit](https://expo.dev/orbit) sits in your menu bar and opens your development and preview builds from Expo on a simulator or on your phone with one click, so it's an easy way to try what a workflow just made. Production builds only open from TestFlight or Google Play.

### Use a coding agent

When you create your app, Expo adds an `AGENTS.md` that tells coding agents how to work with Expo. It doesn't know about vexpo, so ask your agent to run `npm run check` when it's done with a change.

If you have Claude Code, there's also [Expo's plugin](https://docs.expo.dev/agents/claude/). That one has Expo's skills, and it connects your agent to the [Expo MCP server](https://docs.expo.dev/mcp/), so it can read Expo's docs, look into a build that failed and see what Observe found. Your app already has it turned on, but you have to install it once on your Mac. After that, run `/mcp` to sign in to Expo.

```bash
claude plugin install expo@claude-plugins-official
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
   APPLE_KEY_ID=<key id> APPLE_SIGN_IN_KEY=credentials/AuthKey_<key id>.p8 node scripts/rotate-apple-secret.mjs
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

## Push notifications

Your app can tell people when someone signs in to their account on another device. It's off until you add your keys, and after that each person turns it on for themselves in Preferences.

1. Do steps 1 and 2 of [Ship it](#ship-it) first, since a push notification needs your Expo project.
2. For iPhone, give Expo a push key.

   ```bash
   npx eas-cli@latest credentials -p ios
   ```

   Pick the `production` profile, **Push Notifications: Manage your Apple Push Notifications Key** and then **Set up your project to use Push Notifications**.

3. For Android, make a project in [Firebase](https://console.firebase.google.com) and add an Android app with your package name. Download the `google-services.json` it gives you, put it next to `app.json`, and add this line to `android`.

   ```json
   "googleServicesFile": "./google-services.json"
   ```

   Then give Expo a key for that Firebase project. Expo has [a guide for making one](https://docs.expo.dev/push-notifications/fcm-credentials/), and this command is where you add it. Keep that file in the `credentials` folder so it doesn't end up in Git.

   ```bash
   npx eas-cli@latest credentials -p android
   ```

   Pick the `production` profile, **Google Service Account**, **Manage your Google Service Account Key for Push Notifications (FCM V1)** and then **Set up a Google Service Account Key for Push Notifications (FCM V1)**.

4. Turn it on in your backend.

   ```bash
   npx convex env set PUSH_NOTIFICATIONS true
   ```

5. Run `npx expo prebuild`, then build the app again.

Production needs step 4 again with `--prod`. If you turned on [enhanced push security](https://docs.expo.dev/push-notifications/sending-notifications/#additional-security) in Expo, give your backend the token as `EXPO_ACCESS_TOKEN` too.

When you want to send your own, start from `announceSignIn` in `convex/push.ts`. The `url` in `data` is the screen that opens when someone taps it. Each phone is saved with its own sign-in, so someone with two phones gets it on both, and signing out of one stops it there.

If an alert doesn't show up, try sending one from [Expo's push tool](https://expo.dev/notifications) first. Your backend only knows that Expo took the alert, and [Expo's push FAQ](https://docs.expo.dev/push-notifications/faq/) shows how to see what Apple or Google said about it.

## Ship it

These steps are for TestFlight and the App Store, and [Google Play](#ship-it-to-google-play) comes right after. You only do steps 1 to 6 once. After that, step 7 is all you need.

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

   Pick the `production` profile, **App Store Connect: Manage your API Key** and then **Set up your project to use an API Key for EAS Submit**. Use a Team key, because an individual one can upload your app but it won't work for the App Store Connect workflows.

4. Create the app in [App Store Connect](https://appstoreconnect.apple.com/apps). Click the plus button, then **New App**, and use your bundle ID. Then copy the Apple ID from **App Information** into `eas.json`.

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

   If you want email in production too, follow the end of [Email with Resend](#email-with-resend).

6. Tell Expo where both backends are. Swap `<prod>` and `<dev>` for the names in your Convex URLs.

   ```bash
   npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_CONVEX_URL --value https://<prod>.convex.cloud --visibility plaintext
   npx eas-cli@latest env:set --environment production --name EXPO_PUBLIC_CONVEX_SITE_URL --value https://<prod>.convex.site --visibility plaintext
   npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_CONVEX_URL --value https://<dev>.convex.cloud --visibility plaintext
   npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_CONVEX_SITE_URL --value https://<dev>.convex.site --visibility plaintext
   npx eas-cli@latest env:set --environment production --name CONVEX_DEPLOY_KEY --value "$(npx convex deployment token create expo-workflows --prod)" --visibility secret
   npx eas-cli@latest env:set --environment development --name CONVEX_DEPLOY_KEY --value "$(npx convex deployment token create expo-workflows --deployment dev)" --visibility secret
   ```

7. Deploy what's on your Mac.

   ```bash
   npx eas-cli@latest workflow:run .eas/workflows/deploy.yml
   ```

### What a deploy does

It deploys your backend first. Then it checks if the native part of your app matches a build you already have. If it doesn't, Expo makes a new build and uploads it to TestFlight, and to Google Play if you set that up. If it does, your change goes out as an update. The app downloads it the next time it opens, and people see it when they tap the banner or open the app again. If anything fails along the way, you get an email.

People who still have an older version of your app use your new backend too. So if you change or remove something in `convex`, keep what the older version needs until most people have moved on. Undoing an update doesn't undo your backend either.

If you want it to deploy every time you push to `main`, [connect your GitHub repo](https://docs.expo.dev/eas/workflows/get-started/#automate-workflows-with-github-events), and then `git push` is all you need. When you want to push without deploying, put `[eas skip]` in the commit message.

If your project is in an Expo organization, add your username to `usernames` in `deploy.yml`, otherwise you won't get that email. Same goes for `app-review.yml` if you add it.

### Put your pages online

Both stores ask for a link to your privacy policy, Apple wants a support page too, and Google wants a page where people can ask to delete their account. All three are in the `website` folder, and Expo Hosting puts them online for you.

1. In the three `.html` files, change `Your App`, `support@example.com` and `DATE` to yours. Then read the privacy page and make it match your app. It describes what the template collects, so add whatever you added and take out what you don't use.
2. Put them online.

   ```bash
   npx eas-cli@latest deploy --export-dir website --prod
   ```

   The first time, it asks what you want your address to be, and you get something like `https://my-app.expo.app`.

3. Put that address in `store.config.json`, and add the privacy page to `extra.support` in `app.json` so there's a link to it on the Privacy screen.

   ```json
   "privacyUrl": "https://my-app.expo.app/privacy"
   ```

Run the same command again any time you change a page, or add [`website.yml`](#more-workflows) and it happens when you push.

If someone emails you to delete their account, this does the same thing as the button in Settings. Make sure the email came from the address on the account first.

```bash
npx convex run --prod admin:deleteAccount '{"email":"someone@example.com"}'
```

### Ship it to Google Play

Do the steps above first, because Android uses the same Expo project and the same production backend.

1. Create the app in the [Play Console](https://play.google.com/console) with the same package name you have in `app.json`.
2. Set up signing. Expo makes the key for you and keeps it.

   ```bash
   npx eas-cli@latest credentials:configure-build -p android -e production
   ```

3. Give Expo a key so it can upload your app. Expo has [a guide for making one](https://expo.fyi/creating-google-service-account), and then you add it with this command.

   ```bash
   npx eas-cli@latest credentials -p android
   ```

   Pick the `production` profile, **Google Service Account**, **Manage your Google Service Account Key for Play Store Submissions** and then **Set up a Google Service Account Key for Play Store Submissions**.

4. Add Android to `submit.production` in `eas.json`.

   ```json
   "android": { "track": "internal" }
   ```

That last one is also what turns Android on in `deploy.yml`, so from then on every deploy covers both. New builds go to the internal testing track, and you move them to production in the Play Console when you're ready.

Google asks for a few more things before you can go live. The Play Console has a list of them, like your store page, the content rating and whether your app has ads. Every app has to fill in the [Data safety form](https://support.google.com/googleplay/android-developer/answer/10787469), and Expo has the answers for [Expo Observe](https://docs.expo.dev/eas/observe/reference/store-privacy-declarations/) and [Expo Update](https://docs.expo.dev/eas-update/store-privacy-declarations/). The rest of what the template collects is listed in `app-store/README.md`. If your developer account is a personal one from after November 13, 2023, you also need [12 people testing your app for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465) first. And since people can create an account in your app, you need [a web page where they can ask to delete it](https://support.google.com/googleplay/android-developer/answer/13327111), even though they can already do it in Settings. That's the `/delete-account` page you [put online](#put-your-pages-online).

### Links and passkeys on Android

Android only lets your links open the app, and only lets people use passkeys, once your backend says which app is yours. It needs your package name and the fingerprint of the key your app is signed with. This is the one for the app you build on your Mac.

```bash
keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android
```

Copy the part after `SHA256:` and give it to your dev backend.

```bash
npx convex env set ANDROID_PACKAGE com.yourcompany.myapp
npx convex env set ANDROID_SHA256_FINGERPRINTS <fingerprint>
```

Production needs the same two with `--prod`, but with different fingerprints. One is Google's, which you'll find in the Play Console under **App signing**, and the other is Expo's, which `npx eas-cli@latest credentials -p android` shows you. Put a comma between them. **Never put the one from `debug.keystore` in production**, because every Expo app gets that same key.

### After your first deploy

| If you want to | Do this |
| --- | --- |
| Release a new version | Change `version` in `app.json`. Then run `npx eas-cli@latest build -p ios -e production --auto-submit`, and again with `-p android` for Google Play. |
| Undo a bad update | Run `npx eas-cli@latest update:rollback` once for iPhone and once for Android, because each one gets its own update ([how it works](https://docs.expo.dev/eas-update/rollbacks/)). |
| Retry a failed deploy | Open the run on expo.dev and [rerun the failed jobs](https://docs.expo.dev/eas/workflows/manage-workflow-runs/). |
| Find out why a job fails | Add `--ssh` to `workflow:run` to [open a terminal in the job](https://docs.expo.dev/eas/workflows/debug-with-ssh/). |
| Find out why Expo made a new build | Run `npx eas-cli@latest fingerprint:compare`. |
| Control who can change production | [Protect the `production` channel](https://docs.expo.dev/eas/protected-resources/). If you deploy from GitHub, give Expo's GitHub App the Release Manager role too. |

For a new version, always start the build yourself. If you only change `version` and push, it goes out as an update instead of a new build.

### Create the App Group yourself

You only need this if you didn't sign in with your Apple ID in step 2.

1. Create the group `group.<your bundle id>` in [App Groups](https://developer.apple.com/account/resources/identifiers/list/applicationGroup).
2. Turn it on for your app's identifier.
3. Turn it on for `<your bundle id>.ExpoWidgetsTarget` too.

## More workflows

A workflow is just a list of steps that Expo runs for you. Your app comes with `deploy.yml` and `rotate-apple-secret.yml`, and there are eight more in the vexpo repo that you can add if you want them.

| File | What it does | When it starts | What it needs |
| --- | --- | --- | --- |
| `checks.yml` | Checks your code and runs the tests | Pull request | GitHub |
| `pr-update.yml` | Adds a QR code that opens the pull request in your development build | Pull request | GitHub, a development build |
| `pr-preview.yml` | Adds a link that opens the pull request in a browser, and runs the Maestro tests | `preview` label | GitHub, a paid plan |
| `development-builds.yml` | Makes a development build for the simulator and for iPhones, and for Android if you pick it | You start it | |
| `testflight-feedback.yml` | Shows feedback and crashes from TestFlight | New feedback | App Store Connect |
| `app-review.yml` | Emails you the result of App Review | Apple's answer | App Store Connect |
| `observe-new-error.yml` | Shows each new error that stops the app | New error | GitHub |
| `website.yml` | Puts the `website` folder online | Push to `main` that changes it | GitHub, [your address](#put-your-pages-online) |

To add one, swap `<file>` for its name.

```bash
curl -fsSL --create-dirs -o .eas/workflows/<file> https://raw.githubusercontent.com/ramonclaudio/vexpo/main/workflows/<file>
```

For the ones that need App Store Connect, run `npx eas-cli@latest integrations:asc:connect` to connect it. And if you want to start a workflow yourself, it's `npx eas-cli@latest workflow:run .eas/workflows/<file>`.

The paid plans raise the monthly limits and add schedules and browser previews, and [Expo's pricing page](https://expo.dev/pricing) has the details for each plan.

## Account security

- **Leaked passwords** get refused when someone signs up, changes their password or resets it. The app checks with [Have I Been Pwned](https://haveibeenpwned.com/API/v3#PwnedPasswords) and never sends them the password. The catch is that if their service is down, all three stop working until it's back. If you don't want that, remove `haveIBeenPwned` from `convex/auth.ts`.
- **Two-factor** is in Profile for anyone with a password. After the password, the app asks for a code from their authenticator app, and they get backup codes too. Email codes, Apple and passkeys skip that second step.
- **Passkeys** only work on the domain they were made on. If you want your own domain for Convex, set it up before you launch, because changing it later breaks the passkeys people already have.

An iPhone checks which app is yours when you install it. So if passkeys don't work after you change `APPLE_TEAM_ID` or `APP_BUNDLE_ID`, delete the app and install it again.

## App Store

I put together a list of the App Store Connect settings you only have to do once, and it's in [`app-store/README.md`](app-store/README.md).

Your App Store text goes in `store.config.json`, and you can copy `store.config.example.json` to start. Once Apple has processed your first build, this sends it over.

```bash
npx eas-cli@latest metadata:push
```

When you're ready for the App Store, open your app in App Store Connect, add your screenshots and pick the build from TestFlight. Then click **Add for Review** and **Submit for Review**. Replace the empty Home screen before you do, because Apple rejects apps that look unfinished.

## Good to know

- vexpo doesn't open in Expo Go, because the widget, passkeys and Observe are native code that Expo Go doesn't have. `npm run ios` and `npm run android` build your own version of it instead.
- If you make a Release build on your Mac, it still talks to your dev backend. Builds from Expo use the URLs from step 6 of [Ship it](#ship-it).
- The `patches` folder has fixes for `expo-observe` and `expo-widgets` that Expo hasn't released yet, and `npm install` adds them for you. They only fit the versions in `package.json`, so leave those two where they are until a new vexpo comes out without the patches.
- `npx eas-cli@latest env:pull` replaces your `.env.local`, so add `--path <other file>` if you want to keep it.
- You can open a screen from a link with `npx uri-scheme open "my-app://settings" --ios`, or `--android`. Swap `my-app` for the `slug` in your `app.json`.
- The Maestro tests need a Release build, so run `npx expo run:ios --configuration Release` first and then `maestro test -e MAESTRO_APP_ID=<bundle id> .maestro/sign-in.yaml`. There's one for `forgot-password.yaml` too, but that screen only shows up after you [set up email](#email-with-resend). Once you have, you can add it to `flow_path` in `pr-preview.yml`.

vexpo is my own independent project. It isn't made, maintained or endorsed by Expo.

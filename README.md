<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme-dark.png">
  <img alt="vexpo. All you need is a vision. Everything else is wired up. Native UI on iPhone, iPad and Android with Expo UI. Expo, Convex, Better Auth and Resend." src=".github/readme-light.png">
</picture>

# vexpo

I work on Expo a lot, and I wanted to make it simple for anyone to get started with it. So I took the stack I thought made the most sense and made vexpo, to help people get their apps in the app stores as fast as possible without having to redo everything every time. Now my friends and family have their own apps, wired up with everything I learned along the way.

All you need is a vision, because everything else is already wired up. The app, the backend, sign-in, email and shipping work together from the start, so you just add your own accounts and keys and build the part that's yours.

It's one app for iPhone, iPad and Android, and the UI is native on all three. You write a screen once with [Expo UI](https://docs.expo.dev/versions/v59.0.0/sdk/ui/universal/), and it's SwiftUI on iPhone and iPad and Jetpack Compose on Android.

<img alt="The sign-in screen and Settings in dark mode, each on an iPhone and on an Android phone" src=".github/screens.webp">

## Quick start

```bash
npx create-expo-app my-app --template @ramonclaudio/vexpo
cd my-app
```

That gives you 0.10.0, which is on SDK 59. SDK 59 is still a beta, so if you'd rather be on SDK 58 for now, use this command instead and follow the README that comes with it.

```bash
npx create-expo-app my-app --template @ramonclaudio/vexpo@0.8.2
```

Then pick up the [quick start](templates/default/README.md#quick-start) from step 2, and you'll have the app running on your simulator or emulator.

## What you get

- **The app** is made with [Expo](https://expo.dev) SDK 59. The screens use Expo UI and [Expo Router](https://docs.expo.dev/router/introduction/), so the buttons, switches, pop-ups and tabs are the ones each phone already has, and it comes with a widget too.
- **The backend** is [Convex](https://convex.dev). Your database and your server code live in the same project as the app, and your screens update on their own when the data changes.
- **Accounts** use [Better Auth](https://better-auth.com), and it runs inside your Convex backend. People can sign in with a password, an email code, a passkey, Apple or a guest account, and turn on two-factor.
- **Emails** go through [Resend](https://resend.com). That's the sign-in codes, email checks, password resets and email changes.
- **Shipping** is on [Expo Services](https://docs.expo.dev/eas/). You push to `main`, and [Expo Workflows](https://docs.expo.dev/eas/workflows/introduction/) sends it to TestFlight and Google Play, or straight to the phones that already have your app. [Expo Hosting](https://docs.expo.dev/eas/hosting/introduction/) puts your support and privacy pages online too.
- **After it ships**, [Expo Observe](https://docs.expo.dev/eas/observe/introduction/) shows you how fast it is and when it breaks, with errors, crashes and freezes, and [Expo Insights](https://docs.expo.dev/eas-insights/introduction/) shows how many people use each version.

There's a longer list in the [template's README](templates/default/README.md#what-you-get).

It runs on iPad too, where the tabs move to the top or into a sidebar.

<img alt="Settings on an iPad, with the tabs in a sidebar" src=".github/ipad.webp" width="700">

## Build something with it

The template's README walks you through your first feature. It's a list of notes, which takes a table, some server code and a screen. A new note shows up on every device on its own, and you can [follow the steps here](templates/default/README.md#build-your-first-feature).

<img alt="Tapping Add a note on the Home screen, then a second note from another device showing up on its own" src=".github/first-feature.webp" width="300">

## What you need

- A Mac with Xcode 26.4 or newer
- Node 22 (22.13 or newer), Node 24 (24.3 or newer), or Node 26 or newer
- A paid Apple Developer Program membership
- Android Studio if you want your app on Android, and a Google Play developer account once you're ready to put it there
- A Convex account
- An Expo account once you're ready for TestFlight or Google Play
- A Resend account once you want to send real emails

## Learn more

- [Build your first feature](templates/default/README.md#build-your-first-feature)
- [Make it yours](templates/default/README.md#make-it-yours)
- [Work on your app](templates/default/README.md#work-on-your-app)
- [Set up email](templates/default/README.md#email-with-resend)
- [Set up Sign in with Apple](templates/default/README.md#sign-in-with-apple)
- [Send the app to TestFlight](templates/default/README.md#ship-it)
- [Add more workflows](templates/default/README.md#more-workflows)
- [See what changed](CHANGELOG.md)

vexpo is my own independent project. It isn't made, maintained or endorsed by Expo.

## License

This repo is MIT. The template is 0BSD, like Expo's own templates, so your app starts without a license.

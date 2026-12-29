<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme-dark.png">
  <img alt="vexpo" src=".github/readme-light.png">
</picture>

# vexpo

I work on Expo a lot, and I wanted to make it simple for anyone to get started with it. So I took the stack I thought made the most sense and made vexpo, to help people get their apps on the App Store as fast as possible without having to redo everything every time. Now my friends and family have their own apps, wired up with everything I learned along the way.

Sign-in, a backend, email and shipping to TestFlight are already wired up, so you just add your own accounts and keys. It's iOS only, and the screens are all native SwiftUI.

## Quick start

```bash
npx create-expo-app my-app --template @ramonclaudio/vexpo
cd my-app
```

Then pick up the [quick start](templates/default/README.md#quick-start) from step 2, and you'll have the app running on your simulator.

## What you get

- Native SwiftUI screens and tabs, Liquid Glass and a widget, all on Expo SDK 58.
- Sign-in with a password, an email code, a passkey, Apple or a guest account, using [Better Auth](https://better-auth.com).
- A database and server code with [Convex](https://convex.dev).
- Emails for sign-in codes and password resets through [Resend](https://resend.com).
- [Expo Workflows](https://docs.expo.dev/eas/workflows/introduction/) to ship it, so you push to `main` and it goes to TestFlight or straight to the phones that already have your app.
- Speed, error and crash reports from [Expo Observe](https://docs.expo.dev/eas/observe/introduction/).

## What you need

- A Mac with Xcode 26.4 or newer
- Node 22 (22.13 or newer), Node 24 (24.3 or newer), or Node 26 or newer
- An Apple Developer account
- A Convex account
- An Expo account once you're ready for TestFlight
- A Resend account once you want to send real emails

## Learn more

- [Work on your app](templates/default/README.md#work-on-your-app)
- [Set up email](templates/default/README.md#email-with-resend)
- [Set up Sign in with Apple](templates/default/README.md#sign-in-with-apple)
- [Send the app to TestFlight](templates/default/README.md#ship-it)
- [Add more workflows](templates/default/README.md#more-workflows)
- [See what changed](CHANGELOG.md)

vexpo is my own independent project. It isn't made, maintained or endorsed by Expo.

## License

This repo is MIT. The template is 0BSD, like Expo's own templates, so your app starts without a license.

# vexpo

vexpo gives you a working iOS app to start from. It has screens, sign-in, a backend and email. When you are ready, it sends your app to TestFlight.

## Quick start

```bash
npx create-expo-app my-app --template @ramonclaudio/vexpo
cd my-app
```

Then follow the [quick start](templates/default/README.md#quick-start) from step 2. At the end, the app runs on your simulator.

## What you get

- **Screens.** Native SwiftUI screens, tabs, Liquid Glass and a widget, made with Expo SDK 58.
- **Sign-in.** Password, email code, passkey, Apple or guest account, with [Better Auth](https://better-auth.com).
- **Backend.** A database and server code, with [Convex](https://convex.dev).
- **Email.** Sign-in codes and password resets, with [Resend](https://resend.com).
- **Releases.** Push your code to `main`. [Expo Workflows](https://docs.expo.dev/eas/workflows/introduction/) sends it to TestFlight or to the phones that have your app.
- **Reports.** Speed, errors and crashes, with [Expo Observe](https://docs.expo.dev/eas/observe/introduction/).

## What you need

- A Mac with Xcode 26.4 or newer
- Node 22 (22.13 or newer), Node 24 (24.3 or newer), or Node 26 or newer
- An Apple Developer account
- A Convex account
- An Expo account, when you send the app to TestFlight
- A Resend account, when you want to send email

vexpo makes iOS apps only.

## Learn more

- [Work on your app](templates/default/README.md#work-on-your-app)
- [Set up email](templates/default/README.md#email-with-resend)
- [Set up Sign in with Apple](templates/default/README.md#sign-in-with-apple)
- [Send the app to TestFlight](templates/default/README.md#ship-it)
- [Add more workflows](templates/default/README.md#more-workflows)
- [See what changed](CHANGELOG.md)

vexpo is an independent project. Expo does not make, maintain or endorse it.

## License

This repository uses the MIT license. The template uses 0BSD, so your app starts without a license.

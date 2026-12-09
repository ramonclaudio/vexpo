# vexpo

An opinionated Expo template for iOS. When you start an app with `create-expo-app`, you still have to wire up a backend, auth, email and a way to ship it. vexpo does that part for you.

## Quick start

```bash
npx create-expo-app my-app --template @ramonclaudio/vexpo
cd my-app
```

`npm create @ramonclaudio/vexpo my-app` is a shortcut for the same command.

Put your bundle id and Apple team id in `app.json`, run `npx convex dev`, set three Convex values, then `npm run ios`. The app opens on the simulator at the sign-in screen. The [template README](templates/default/README.md#quick-start) has the exact commands.

## What you get

- Native SwiftUI screens with `@expo/ui`, Expo Router native tabs, Liquid Glass and a Home Screen and Lock Screen widget, on Expo SDK 58.
- A Convex backend with Better Auth: email codes, passwords, Sign in with Apple, guest mode, sessions and account deletion.
- Emails through Resend.
- Expo Observe for startup and screen performance, errors and native crashes.
- Expo Workflows that ship the app. Push to `main` and Expo deploys Convex, then builds for TestFlight if the native code changed (a new fingerprint), or sends an over-the-air update to the builds you already shipped if it didn't.
- Seven optional workflows in [`workflows/`](workflows): pull request checks, update previews with a QR code, previews on Expo Simulators with Maestro tests, development builds, TestFlight feedback, App Review emails and new Observe errors.

## Your daily loop

`npm start` to develop, `npx expo install` to add packages, `npx expo lint` and `npx expo-doctor` before you push, and `git push` to ship. The [template README](templates/default/README.md#your-daily-loop) covers each step.

## Free and paid

The Free plan runs the deploy, Apple secret, checks and update preview workflows, within a monthly quota of builds and updates. Paid plans add more of both, plus browser previews on Expo Simulators with Maestro tests, scheduled workflows and more Expo Observe events. See [what each plan covers](templates/default/README.md#what-each-plan-covers) and [Expo pricing](https://expo.dev/pricing).

## You need

A Mac with Xcode 26.4 or newer, Node 22 (22.13 or newer), 24 (24.3 or newer) or 26 and later, an Apple Developer account, a [Convex](https://convex.dev) account, and an [Expo](https://expo.dev) account when you ship. [Resend](https://resend.com) is optional until you want real emails. The app is iOS only.

## Get started

The template lives in [`templates/default`](templates/default). Its [README](templates/default/README.md) walks you through running it locally, setting up email and Sign in with Apple, and shipping with Expo Workflows, one Expo, EAS or Convex command at a time.

vexpo is an independent project. It isn't made, maintained or endorsed by Expo.

## License

The repository is MIT. The template package is 0BSD, like Expo's own templates, so apps you create from it start without a license.

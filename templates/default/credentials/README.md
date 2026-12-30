# credentials/

Keep your Apple and Google keys here. Git ignores everything in this folder except this README.

| File | What it is | Where it's used |
| --- | --- | --- |
| the Sign in with Apple `.p8` | signs the Sign in with Apple client secret | `scripts/rotate-apple-secret.mjs` locally, and the `APPLE_SIGN_IN_KEY` file environment variable on Expo |
| the App Store Connect API key `.p8` | lets Expo upload builds and read TestFlight | upload it once with `npx eas-cli@latest credentials -p ios` |
| the Google service account key `.json` | lets Expo upload to Google Play | upload it once with `npx eas-cli@latest credentials -p android` |

The Apple ones download as `AuthKey_<key id>.p8`. The README's [Sign in with Apple](../README.md#sign-in-with-apple) and [Ship it](../README.md#ship-it) sections cover each step.

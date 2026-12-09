# App Store Connect checklist

One-time settings you make in App Store Connect. `[metadata:push]` items also live in `store.config.json` and re-push with `npx eas-cli@latest metadata:push` ([Expo Metadata](https://docs.expo.dev/eas/metadata/)). `[dashboard]` items have no API in Expo Metadata, so you set them by hand.

## App Information

- `[metadata:push]` Subtitle
- `[metadata:push]` Primary and secondary category (placeholder is Developer Tools, change it)
- `[dashboard]` Content rights declaration
- `[metadata:push]` Age rating questionnaire, in `store.config.json` advisory. The template answers no to messaging, user-generated content, advertising and the other new questions, because nothing in it shows one user's content to another. Change them when your app does.
- `[dashboard]` The Social Media, Shared Location, and Dating and Relationships age rating questions. Expo Metadata doesn't have them yet.

## App Privacy

- `[dashboard]` Data-collection nutrition labels. The template collects contact info, user content (the profile photo and bio) and a User ID linked to identity, plus a Device ID, usage data, coarse location and diagnostics that aren't ([Expo Update privacy answers](https://docs.expo.dev/eas-update/store-privacy-declarations/), [Expo Observe privacy answers](https://docs.expo.dev/eas/observe/reference/store-privacy-declarations/)). `expo-observe` accounts for the usage data, the country it derives from the IP address, and most of the diagnostics. The device id under identifiers and the crash data under diagnostics also come from `expo-updates`, so they stay without `expo-observe`. Contact info, user content and diagnostics are for app functionality, identifiers for app functionality and analytics, and usage data and location for analytics. Nothing is used for tracking.
- `[metadata:push]` Privacy policy URL

## Pricing and Availability

- `[dashboard]` Price and country availability
- `[dashboard]` Apple Silicon Mac and Vision Pro availability. Leave both off unless you test on them.

## Version page

- `[metadata:push]` Support URL, marketing URL, copyright
- `[metadata:push]` App Review contact and demo login, review notes. Create the matching account on the production deployment, with the password you put in `store.config.json`:

  ```bash
  npx convex run --prod admin:createReviewAccount '{"email":"review@yourdomain.com","password":"<password>","name":"App Review"}'
  ```

- `[metadata:push]` Automatic or phased release
- `[dashboard]` Build attachment. Leave the version unattached until you mean to ship.
- `[dashboard]` Screenshots. 6.9-inch at 1320x2868 and 6.7-inch at 1290x2796, portrait PNGs, up to ten each.

## App Accessibility

- `[dashboard]` The template ships with VoiceOver, Voice Control, Larger Text, Dark Interface, Differentiate Without Color, Sufficient Contrast and Reduced Motion on. Captions and audio descriptions are off because nothing plays media. An app set to Dark in its own settings while the system is Light shows a white launch screen first, because `userInterfaceStyle` is automatic and the in-app choice applies in JavaScript.
- Apple judges by task. Every common task (first launch, sign in, purchase, settings, the app's main job) has to work with the feature on.
- Re-check every feature against your own screens before you publish. The declaration describes the template, and Apple holds you to it.

## TestFlight

- The `testflight` job in `.eas/workflows/deploy.yml` uploads each build. Add `internal_groups` or `external_groups` to its `params` to hand builds to beta groups ([testflight job](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/#testflight)).
- `[dashboard]` Test Information (beta description, feedback email, URLs, review contact, demo login). Required before you add an external tester.

## Usually not applicable

- Encryption is answered per build by `ios.config.usesNonExemptEncryption: false` in `app.config.ts`.
- Digital Services Act trader status. Non-trader fits a free app.
- Vietnam game license, medical device declaration, subscription server notifications. Skip unless they apply.

Keep `store.config.json` as the source of truth. `npx eas-cli@latest metadata:pull` writes it from the live listing, which is easier than copying a `[metadata:push]` field you set by hand back into it. The working file is gitignored because it holds the demo password, so put anything you want versioned into `store.config.example.json`.

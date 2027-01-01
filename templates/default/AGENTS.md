# vexpo

An Expo app for iPhone and iPad: SwiftUI screens through `@expo/ui`, a Convex backend in `convex/`, Better Auth for accounts (it runs inside Convex), Resend for email, and Expo Services for builds, updates and monitoring. `README.md` covers setup, a first feature, email and shipping.

- Run `npm run check` before you call a task done. Its lint messages explain this app's rules.
- Use `authMutation` and `optionalAuthQuery` from `convex/functions.ts` for anything a person owns. Delete it in `deleteAppUser` and move it in `mergeGuestData`.
- Look Expo APIs up with `npx @expo/agent-cli docs:search <query>` instead of answering from memory, and add packages with `npx expo install`.
- Use `npm start`, `npm run ios` and `npm run prebuild` instead of the bare `npx expo` commands. They set `APP_VARIANT=development`.
- Never read `.env*` files, `credentials/` or signing keys. Ask before running `deploy.yml`, because it ships to users.

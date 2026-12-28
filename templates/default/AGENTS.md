# vexpo

An iOS-only Expo app: SwiftUI screens through `@expo/ui`, a Convex backend in `convex/` and Better Auth. `README.md` covers setup, email and shipping.

- Run `npm run check` before you call a task done. Its lint messages explain this app's rules.
- Look Expo APIs up with `npx @expo/agent-cli docs:search <query>` instead of answering from memory, and add packages with `npx expo install`.
- Use `npm start`, `npm run ios` and `npm run prebuild` instead of the bare `npx expo` commands. They set `APP_VARIANT=development`.
- Never read `.env*` files, `credentials/` or signing keys. Ask before running `deploy.yml`, because it ships to users.

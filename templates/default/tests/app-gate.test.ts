import { expect, test } from "vitest";

import { resolveAppGate } from "@/lib/app-gate";

test("signed out wins over everything else", () => {
  expect(resolveAppGate({ isAuthenticated: false, me: undefined, seen: true })).toBe("signed-out");
});

test("a session without a loaded profile is loading", () => {
  expect(resolveAppGate({ isAuthenticated: true, me: undefined, seen: true })).toBe("loading");
});

test("an account scheduled for deletion goes to restore", () => {
  expect(resolveAppGate({ isAuthenticated: true, me: { deletedAt: 1 }, seen: false })).toBe("restore");
});

test("onboarding decides between welcome and the app", () => {
  expect(resolveAppGate({ isAuthenticated: true, me: {}, seen: false })).toBe("welcome");
  expect(resolveAppGate({ isAuthenticated: true, me: {}, seen: true })).toBe("app");
});

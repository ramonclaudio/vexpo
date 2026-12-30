export type AppGate = "loading" | "signed-out" | "welcome" | "app" | "restore";
export type SettledGate = Exclude<AppGate, "loading">;

export function resolveAppGate(input: {
  isPending: boolean;
  isAuthenticated: boolean;
  me: { deletedAt?: number } | null | undefined;
  seen: boolean;
}): AppGate {
  if (!input.isAuthenticated) return input.isPending ? "loading" : "signed-out";
  if (input.me === undefined) return "loading";
  if (input.me?.deletedAt) return "restore";
  return input.seen ? "app" : "welcome";
}

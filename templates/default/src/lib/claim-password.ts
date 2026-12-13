let held: { email: string; password: string } | null = null;

function normalize(email: string): string {
  return email.trim().toLowerCase();
}

export function holdClaimPassword(email: string, password: string): void {
  held = { email: normalize(email), password };
}

export function claimPasswordFor(email: string): string | undefined {
  return held?.email === normalize(email) ? held.password : undefined;
}

export function releaseClaimPassword(): void {
  held = null;
}

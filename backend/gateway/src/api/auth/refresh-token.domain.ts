const REUSE_GRACE_MS = 10_000;

export interface RefreshTokenState {
  expiresAt: Date;
  replacedAt: Date | null;
  revokedAt: Date | null;
}

export type RefreshDecision = "renew" | "reject" | "revokeSession";

export function decideRefresh(
  { expiresAt, replacedAt, revokedAt }: RefreshTokenState,
  now: Date,
): RefreshDecision {
  if (revokedAt || expiresAt <= now) return "reject";
  if (!replacedAt) return "renew";
  const replacedMsAgo = now.getTime() - replacedAt.getTime();
  return replacedMsAgo <= REUSE_GRACE_MS ? "renew" : "revokeSession";
}

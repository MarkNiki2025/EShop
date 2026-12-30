import { describe, expect, it } from "vitest";
import { decideRefresh } from "@/internal/refresh-tokens/refresh-token.domain.js";

const now = new Date("2026-12-30T12:00:00Z");
const secondsAgo = (seconds: number) =>
  new Date(now.getTime() - seconds * 1000);
const active = {
  expiresAt: secondsAgo(-60),
  replacedAt: null,
  revokedAt: null,
};

describe("decideRefresh", () => {
  it("renews an active token", () => {
    expect(decideRefresh(active, now)).toBe("renew");
  });

  it("renews for a second tab right after the token was replaced", () => {
    const token = { ...active, replacedAt: secondsAgo(5) };
    expect(decideRefresh(token, now)).toBe("renew");
  });

  it("revokes the session when an old replaced token comes back", () => {
    const token = { ...active, replacedAt: secondsAgo(11) };
    expect(decideRefresh(token, now)).toBe("revokeSession");
  });

  it("rejects expired and revoked tokens", () => {
    expect(decideRefresh({ ...active, expiresAt: now }, now)).toBe("reject");
    const revoked = {
      ...active,
      replacedAt: secondsAgo(5),
      revokedAt: secondsAgo(1),
    };
    expect(decideRefresh(revoked, now)).toBe("reject");
  });
});

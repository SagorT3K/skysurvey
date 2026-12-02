import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitsForTest } from "@/lib/rate-limit";

describe("rate-limit", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("allows up to limit requests and blocks subsequent ones until window slides", () => {
    const start = 1_000_000;
    expect(checkRateLimit("k1", { limit: 2, windowMs: 10_000, now: start }).allowed).toBe(true);
    expect(checkRateLimit("k1", { limit: 2, windowMs: 10_000, now: start + 1000 }).allowed).toBe(true);

    const blocked = checkRateLimit("k1", { limit: 2, windowMs: 10_000, now: start + 2000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(8);

    const afterWindow = checkRateLimit("k1", { limit: 2, windowMs: 10_000, now: start + 10_001 });
    expect(afterWindow.allowed).toBe(true);
  });
});

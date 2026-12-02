import { describe, expect, it } from "vitest";
import { effectiveSharePercent, levelFromScore, levelProgress } from "@/lib/score";

describe("score & trust levels", () => {
  it("computes levelFromScore with minimum level 1", () => {
    expect(levelFromScore(0)).toBe(1);
    expect(levelFromScore(99)).toBe(1);
    expect(levelFromScore(100)).toBe(1);
    expect(levelFromScore(199)).toBe(1);
    expect(levelFromScore(200)).toBe(2);
    expect(levelFromScore(350)).toBe(3);
  });

  it("computes effectiveSharePercent (+2% per level above 1)", () => {
    expect(effectiveSharePercent(70, 100)).toBe(70);
    expect(effectiveSharePercent(70, 200)).toBe(72);
    expect(effectiveSharePercent(70, 350)).toBe(74);
    expect(effectiveSharePercent(70, 500)).toBe(78);
  });

  it("computes accurate non-zero percentage progress within each level", () => {
    expect(levelProgress(100)).toEqual({
      level: 1,
      into: 0,
      needed: 100,
      remaining: 100,
      pct: 0,
    });
    expect(levelProgress(150)).toEqual({
      level: 1,
      into: 50,
      needed: 100,
      remaining: 50,
      pct: 50,
    });
    expect(levelProgress(275)).toEqual({
      level: 2,
      into: 75,
      needed: 100,
      remaining: 25,
      pct: 75,
    });
    expect(levelProgress(199)).toEqual({
      level: 1,
      into: 99,
      needed: 100,
      remaining: 1,
      pct: 99,
    });
  });
});

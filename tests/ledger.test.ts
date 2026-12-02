import { describe, expect, it } from "vitest";
import { coinsForPayout } from "@/lib/ledger";

describe("coinsForPayout", () => {
  it("calculates rounded coins based on share percent and coin rate", () => {
    expect(coinsForPayout(100, 70, 1)).toBe(70);
    expect(coinsForPayout(150, 72, 1)).toBe(108);
    expect(coinsForPayout(1, 70, 1)).toBe(1);
    expect(coinsForPayout(0, 70, 1)).toBe(0);
    expect(coinsForPayout(100, 70, 0)).toBe(0);
  });
});

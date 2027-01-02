import { describe, it, expect } from "vitest";
import { displayRating } from "@/lib/ratings/map";

describe("displayRating", () => {
  it("hides the average until the minimum number of ratings", () => {
    expect(displayRating({ avg: 5, count: 0 })).toBeNull();
    expect(displayRating({ avg: 5, count: 2 })).toBeNull();
    expect(displayRating({ avg: 5, count: 3 })).not.toBeNull();
  });

  it("shrinks a small sample toward the prior mean (a lone-ish 5 isn't 5.0)", () => {
    // 3 ratings of 5, prior mean 4 weight 3 → (3*4 + 5*3)/(3+3) = 27/6 = 4.5
    expect(displayRating({ avg: 5, count: 3 })).toBe(4.5);
  });

  it("converges to the raw average as the sample grows", () => {
    const big = displayRating({ avg: 5, count: 997 });
    expect(big).not.toBeNull();
    expect(big!).toBeGreaterThan(4.9);
  });

  it("honors custom thresholds and priors", () => {
    expect(displayRating({ avg: 4, count: 1 }, { minCount: 1, priorMean: 4, priorWeight: 0 })).toBe(4);
  });
});

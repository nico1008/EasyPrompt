import { describe, it, expect } from "vitest";
import { rowToCounts, EMPTY_COUNTS } from "@/lib/metrics/map";

describe("rowToCounts", () => {
  it("parses bigint-over-the-wire strings", () => {
    expect(rowToCounts({ uses: "1240", views: "5000" })).toEqual({ uses: 1240, views: 5000 });
  });

  it("accepts numbers and truncates to ints", () => {
    expect(rowToCounts({ uses: 12.9, views: 3.1 })).toEqual({ uses: 12, views: 3 });
  });

  it("treats null/garbage as zero", () => {
    expect(rowToCounts({ uses: null, views: null })).toEqual(EMPTY_COUNTS);
    expect(rowToCounts({ uses: "nope", views: "x" })).toEqual(EMPTY_COUNTS);
  });

  it("never returns a negative count", () => {
    expect(rowToCounts({ uses: -5, views: -1 })).toEqual({ uses: 0, views: 0 });
  });
});

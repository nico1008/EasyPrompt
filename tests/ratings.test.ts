import { describe, it, expect } from "vitest";
import { ratingSchema, ratingTargetSchema } from "@/lib/ratings/schema";
import { rowToAggregate, EMPTY_AGGREGATE } from "@/lib/ratings/map";

describe("ratingSchema", () => {
  it("accepts whole numbers 1–5", () => {
    for (const n of [1, 2, 3, 4, 5]) expect(ratingSchema.safeParse(n).success).toBe(true);
  });

  it("rejects out-of-range and non-integers", () => {
    for (const n of [0, 6, -1, 2.5, NaN]) expect(ratingSchema.safeParse(n).success).toBe(false);
  });
});

describe("ratingTargetSchema", () => {
  it("accepts a catalog target with a key", () => {
    expect(ratingTargetSchema.safeParse({ kind: "catalog", key: "weekly-meal-planner" }).success).toBe(true);
  });

  it("rejects an unknown kind or empty key", () => {
    expect(ratingTargetSchema.safeParse({ kind: "user", key: "x" }).success).toBe(false);
    expect(ratingTargetSchema.safeParse({ kind: "catalog", key: "" }).success).toBe(false);
  });
});

describe("rowToAggregate", () => {
  it("parses numeric strings (postgres numeric/bigint over the wire)", () => {
    expect(rowToAggregate({ avg: "4.5", count: "3" })).toEqual({ avg: 4.5, count: 3 });
  });

  it("rounds avg to one decimal place", () => {
    expect(rowToAggregate({ avg: 4.25, count: 2 }).avg).toBe(4.3);
    expect(rowToAggregate({ avg: 3.333333, count: 9 }).avg).toBe(3.3);
  });

  it("treats null/garbage as an empty aggregate", () => {
    expect(rowToAggregate({ avg: null, count: null })).toEqual({ avg: 0, count: 0 });
    expect(rowToAggregate({ avg: "nope", count: "x" })).toEqual(EMPTY_AGGREGATE);
  });

  it("never returns a negative count", () => {
    expect(rowToAggregate({ avg: 0, count: -5 }).count).toBe(0);
  });
});

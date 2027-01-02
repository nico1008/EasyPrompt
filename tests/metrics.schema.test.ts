import { describe, it, expect } from "vitest";
import {
  metricTargetSchema,
  metricActionSchema,
  trackInputSchema,
} from "@/lib/metrics/schema";

describe("metricTargetSchema", () => {
  it("accepts catalog, example_prompt, and community (user_*) targets", () => {
    expect(metricTargetSchema.safeParse({ kind: "catalog", key: "weekly-meal-planner" }).success).toBe(true);
    expect(metricTargetSchema.safeParse({ kind: "example_prompt", key: "x" }).success).toBe(true);
    expect(metricTargetSchema.safeParse({ kind: "user_prompt", key: "x" }).success).toBe(true);
    expect(metricTargetSchema.safeParse({ kind: "user_template", key: "x" }).success).toBe(true);
  });

  it("rejects unknown kinds and empty keys", () => {
    expect(metricTargetSchema.safeParse({ kind: "bogus", key: "x" }).success).toBe(false);
    expect(metricTargetSchema.safeParse({ kind: "catalog", key: "" }).success).toBe(false);
  });
});

describe("metricActionSchema", () => {
  it("accepts the five tracked actions", () => {
    for (const a of ["copy", "open_chatgpt", "open_claude", "open_gemini", "view"])
      expect(metricActionSchema.safeParse(a).success).toBe(true);
  });

  it("rejects anything else", () => {
    expect(metricActionSchema.safeParse("like").success).toBe(false);
    expect(metricActionSchema.safeParse("open_grok").success).toBe(false);
  });
});

describe("trackInputSchema", () => {
  const sid = "0123456789abcdef0123456789abcdef"; // 32 hex chars

  it("accepts a well-formed payload", () => {
    expect(
      trackInputSchema.safeParse({ kind: "catalog", key: "x", action: "copy", sid }).success
    ).toBe(true);
  });

  it("rejects a malformed session id", () => {
    expect(
      trackInputSchema.safeParse({ kind: "catalog", key: "x", action: "copy", sid: "short" }).success
    ).toBe(false);
    expect(
      trackInputSchema.safeParse({ kind: "catalog", key: "x", action: "copy", sid: "ZZZ" }).success
    ).toBe(false);
  });
});

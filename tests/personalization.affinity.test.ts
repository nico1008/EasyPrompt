import { describe, it, expect } from "vitest";
import { computeAffinity, affinityScore } from "@/lib/personalization/affinity";

describe("computeAffinity", () => {
  it("weights templates > saved > bookmarks and sums per category", () => {
    const m = computeAffinity({
      bookmarkCategories: ["life", "work"],
      savedCategories: ["work"],
      templateCategories: ["work"],
    });
    expect(m.get("work")).toBe(1 + 2 + 3);
    expect(m.get("life")).toBe(1);
  });

  it("ignores empty categories", () => {
    const m = computeAffinity({
      bookmarkCategories: ["", "life"],
      savedCategories: [],
      templateCategories: [],
    });
    expect(m.get("life")).toBe(1);
    expect(m.has("")).toBe(false);
  });

  it("affinityScore returns 0 for an unknown category", () => {
    expect(affinityScore(new Map(), "x")).toBe(0);
    expect(affinityScore(new Map([["work", 5]]), "work")).toBe(5);
  });
});

import { describe, it, expect } from "vitest";
import { normalizeCategory, promptPublicVisibilityError } from "@/lib/library/publishGuard";

describe("normalizeCategory", () => {
  it("accepts a known category id", () => {
    expect(normalizeCategory("life")).toBe("life");
  });
  it("rejects unknown / non-string values", () => {
    expect(normalizeCategory("not-a-category")).toBeNull();
    expect(normalizeCategory("")).toBeNull();
    expect(normalizeCategory(null)).toBeNull();
    expect(normalizeCategory(42)).toBeNull();
  });
});

describe("promptPublicVisibilityError", () => {
  it("rejects an empty body", () => {
    expect(promptPublicVisibilityError("   ", "life")).toBe(
      "Add some content before making this public."
    );
  });
  it("rejects a missing category", () => {
    expect(promptPublicVisibilityError("# Real content", null)).toBe(
      "Pick a category before making this public."
    );
  });
  it("passes when both are present", () => {
    expect(promptPublicVisibilityError("# Real content", "life")).toBeNull();
  });
});

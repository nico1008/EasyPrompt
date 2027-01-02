import { describe, it, expect } from "vitest";
import { bodySchema, nameSchema, MAX_BODY } from "@/lib/savedPrompts/schema";

describe("manual prompt bodySchema", () => {
  it("accepts a normal markdown body and trims it", () => {
    const r = bodySchema.safeParse("  # Role\nYou are…  ");
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toBe("# Role\nYou are…");
  });

  it("rejects an empty body", () => {
    expect(bodySchema.safeParse("   ").success).toBe(false);
  });

  it("rejects a body over the size cap", () => {
    expect(bodySchema.safeParse("x".repeat(MAX_BODY + 1)).success).toBe(false);
  });
});

describe("nameSchema", () => {
  it("rejects empty and over-long names", () => {
    expect(nameSchema.safeParse("").success).toBe(false);
    expect(nameSchema.safeParse("a".repeat(121)).success).toBe(false);
    expect(nameSchema.safeParse("My prompt").success).toBe(true);
  });
});

import { describe, it, expect } from "vitest";
import { makeShareSlug, shareSlugSchema, shareUrl } from "@/lib/notebooks/share";

describe("makeShareSlug", () => {
  it("produces a 32-char lowercase hex token", () => {
    const slug = makeShareSlug();
    expect(slug).toMatch(/^[0-9a-f]{32}$/);
  });

  it("is effectively unique across many calls", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 1000; i++) seen.add(makeShareSlug());
    expect(seen.size).toBe(1000);
  });

  it("always validates against shareSlugSchema", () => {
    for (let i = 0; i < 50; i++) {
      expect(shareSlugSchema.safeParse(makeShareSlug()).success).toBe(true);
    }
  });
});

describe("shareSlugSchema", () => {
  it("rejects empty, too-short, and unsafe input", () => {
    expect(shareSlugSchema.safeParse("").success).toBe(false);
    expect(shareSlugSchema.safeParse("abc").success).toBe(false);
    expect(shareSlugSchema.safeParse("../etc/passwd").success).toBe(false);
    expect(shareSlugSchema.safeParse("has spaces here").success).toBe(false);
    expect(shareSlugSchema.safeParse("UPPER1234").success).toBe(false);
  });

  it("accepts a normal slug", () => {
    expect(shareSlugSchema.safeParse("a1b2c3d4e5").success).toBe(true);
  });
});

describe("shareUrl", () => {
  it("joins origin + slug without a double slash", () => {
    expect(shareUrl("https://x.com", "abc12345")).toBe("https://x.com/p/abc12345");
    expect(shareUrl("https://x.com/", "abc12345")).toBe("https://x.com/p/abc12345");
  });
});

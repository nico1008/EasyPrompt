import { describe, expect, it } from "vitest";
import { safeAuthRedirect } from "@/lib/auth/redirects";

describe("auth redirects", () => {
  it("accepts same-site paths with query strings", () => {
    expect(safeAuthRedirect("/my?filter=prompts")).toBe("/my?filter=prompts");
  });

  it("rejects protocol-relative and non-path values", () => {
    expect(safeAuthRedirect("/\\evil.example")).toBe("/my");
    expect(safeAuthRedirect("//evil.example")).toBe("/my");
    expect(safeAuthRedirect("https://evil.example")).toBe("/my");
    expect(safeAuthRedirect("my")).toBe("/my");
    expect(safeAuthRedirect(null)).toBe("/my");
  });

  it("uses a safe fallback when provided", () => {
    expect(safeAuthRedirect("https://evil.example", "/templates")).toBe("/templates");
    expect(safeAuthRedirect("https://evil.example", "//evil.example")).toBe("/my");
  });
});

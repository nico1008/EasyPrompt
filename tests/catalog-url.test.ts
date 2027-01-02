import { describe, expect, it } from "vitest";
import { catalogUrlPath } from "@/lib/browse/catalogUrl";

describe("catalogUrlPath", () => {
  it("keeps non-catalog parameters and writes meaningful catalog state", () => {
    expect(
      catalogUrlPath(
        "https://example.test/templates?campaign=summer#results",
        { q: "landing page", category: "Writing", sort: "popular" },
        { q: "", category: "All", sort: "popular" }
      )
    ).toBe("/templates?campaign=summer&q=landing+page&category=Writing#results");
  });

  it("removes parameters when controls return to their defaults", () => {
    expect(
      catalogUrlPath(
        "https://example.test/prompts?q=old&category=Writing&sort=az",
        { q: "", category: "All", sort: "popular" },
        { q: "", category: "All", sort: "popular" }
      )
    ).toBe("/prompts");
  });
});

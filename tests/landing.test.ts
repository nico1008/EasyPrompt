import { describe, expect, it } from "vitest";
import { featuredEntries, landingCatalog } from "@/lib/browse/landing";
import { searchCatalog } from "@/lib/browse/search";
import { getExamplePrompt } from "@/data/prompts";
import { getTemplate } from "@/data/templates";
import { getWorkflow } from "@/data/workflows";

describe("landing page discovery", () => {
  it("uses unique, resolvable public destinations without serializing full content", () => {
    expect(new Set(landingCatalog.map((entry) => entry.href)).size).toBe(landingCatalog.length);
    for (const entry of landingCatalog) {
      const [, path, slug] = entry.href.split("/");
      const resolve = { templates: getTemplate, workflows: getWorkflow, prompts: getExamplePrompt }[path];
      expect(resolve?.(slug)?.slug, entry.href).toBe(slug);
      expect(entry).not.toHaveProperty("body");
      expect(entry).not.toHaveProperty("steps");
    }
    expect(new Set(featuredEntries.map((entry) => entry.type)).size).toBe(3);
  });

  it("ranks title matches before supporting text across all three formats", () => {
    expect(searchCatalog(landingCatalog, "  Write a COVER-letter ").map((entry) => entry.href)).toEqual([
      "/templates/tailored-cover-letter",
      "/prompts/swe-cover-letter",
      "/workflows/job-application-pack",
    ]);
  });

  it("matches words in any order and accepts format names", () => {
    expect(searchCatalog(landingCatalog, "table react prompt")[0].href).toBe("/prompts/react-table-scaffold");
    expect(searchCatalog(landingCatalog, "create a workout plan")[0].href).toBe("/templates/workout-plan");
  });

  it("does not turn punctuation or unrelated tasks into matches", () => {
    for (const query of ["", " ... ", "meal spreadsheets", "учебник"]) {
      expect(searchCatalog(landingCatalog, query)).toEqual([]);
    }
  });
});

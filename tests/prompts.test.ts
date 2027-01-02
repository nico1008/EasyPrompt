import { describe, it, expect } from "vitest";
import {
  EXAMPLE_PROMPTS,
  getExamplePrompt,
  promptCountFor,
  promptCategories,
} from "@/data/prompts";
import { CATEGORIES, TEMPLATES, getTemplate } from "@/data/templates";
import { ICON_NAMES } from "@/components/iconNames";

const CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));
const ICON_SET = new Set<string>(ICON_NAMES);
const CATALOG_SLUGS = new Set(TEMPLATES.map((t) => t.slug));

describe("EXAMPLE_PROMPTS integrity", () => {
  it("has unique ids and slugs", () => {
    const ids = EXAMPLE_PROMPTS.map((p) => p.id);
    const slugs = EXAMPLE_PROMPTS.map((p) => p.slug);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("uses valid categories and icons", () => {
    for (const p of EXAMPLE_PROMPTS) {
      expect(CATEGORY_IDS.has(p.category), `${p.slug} category`).toBe(true);
      expect(ICON_SET.has(p.icon), `${p.slug} icon`).toBe(true);
    }
  });

  it("has a non-empty body and required copy", () => {
    for (const p of EXAMPLE_PROMPTS) {
      expect(p.body.trim().length, `${p.slug} body`).toBeGreaterThan(0);
      expect(p.title.trim().length).toBeGreaterThan(0);
      expect(p.blurb.trim().length).toBeGreaterThan(0);
      expect(p.tag.trim().length).toBeGreaterThan(0);
    }
  });

  it("never collides with a catalog Template slug (so /prompts/[slug] redirects are safe)", () => {
    for (const p of EXAMPLE_PROMPTS) {
      expect(CATALOG_SLUGS.has(p.slug), `${p.slug} collides with a catalog slug`).toBe(false);
    }
  });

  it("points sourceTemplateSlug at a real catalog Template when set", () => {
    for (const p of EXAMPLE_PROMPTS) {
      if (p.sourceTemplateSlug) {
        expect(getTemplate(p.sourceTemplateSlug), `${p.slug} source`).toBeDefined();
      }
    }
  });
});

describe("prompt helpers", () => {
  it("getExamplePrompt resolves by slug", () => {
    const first = EXAMPLE_PROMPTS[0];
    expect(getExamplePrompt(first.slug)?.id).toBe(first.id);
    expect(getExamplePrompt("__nope__")).toBeUndefined();
  });

  it("promptCountFor('all') equals the catalog size and per-category counts sum to it", () => {
    expect(promptCountFor("all")).toBe(EXAMPLE_PROMPTS.length);
    const sum = CATEGORIES.reduce((n, c) => n + promptCountFor(c.id), 0);
    expect(sum).toBe(EXAMPLE_PROMPTS.length);
  });

  it("promptCategories only returns categories that contain prompts", () => {
    for (const c of promptCategories()) {
      expect(promptCountFor(c.id)).toBeGreaterThan(0);
    }
  });
});

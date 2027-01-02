import { describe, it, expect } from "vitest";
import {
  TEMPLATES,
  CATEGORIES,
  getTemplate,
  categoryLabel,
  countFor,
  relatedTemplates,
  questionCount,
  displayTitle,
} from "@/data/templates";
import { buildPrompt, defaultAnswers } from "@/lib/buildPrompt";

/* Mirror of the `IconName` union (a type, so not available at runtime). Keep in
   sync with components/Icon.tsx — this list is the contract the catalog must
   honor. */
const VALID_ICONS = new Set([
  "meal", "letter", "lesson", "email", "house", "toast", "workout", "code",
  "review", "teacher", "chart", "briefcase", "search", "copy", "download",
  "share", "check", "star", "arrow-right", "menu", "zap", "clock",
  "bookmark", "plus", "x", "trash", "chevron",
  "list", "user", "users", "megaphone", "shield", "wrench", "book", "scale",
  "note", "heading", "minus", "more",
]);

describe("catalog helpers", () => {
  it("getTemplate returns a template by slug, undefined for a miss", () => {
    const first = TEMPLATES[0];
    expect(getTemplate(first.slug)?.id).toBe(first.id);
    expect(getTemplate("does-not-exist")).toBeUndefined();
  });

  it("categoryLabel resolves known ids and falls back to the id itself", () => {
    expect(categoryLabel(CATEGORIES[0].id)).toBe(CATEGORIES[0].label);
    expect(categoryLabel("unknown-cat")).toBe("unknown-cat");
  });

  it("countFor sums across categories to the catalog total", () => {
    expect(countFor("all")).toBe(TEMPLATES.length);
    const sum = CATEGORIES.reduce((n, c) => n + countFor(c.id), 0);
    expect(sum).toBe(TEMPLATES.length);
  });

  it("relatedTemplates respects the limit and excludes the current slug", () => {
    const slug = TEMPLATES[0].slug;
    const related = relatedTemplates(slug, 3);
    expect(related.length).toBeLessThanOrEqual(3);
    expect(related.every((t) => t.slug !== slug)).toBe(true);
  });

  it("questionCount equals fields + checkboxes", () => {
    const t = TEMPLATES[0];
    expect(questionCount(t)).toBe(t.fields.length + t.checkboxes.length);
  });

  it("displayTitle returns a non-empty string for every template", () => {
    for (const t of TEMPLATES) {
      expect(displayTitle(t).length).toBeGreaterThan(0);
    }
  });
});

describe("catalog integrity", () => {
  it("has at least one template", () => {
    expect(TEMPLATES.length).toBeGreaterThan(0);
  });

  it("slugs are unique", () => {
    const slugs = TEMPLATES.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("ids are unique", () => {
    const ids = TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every category is defined in CATEGORIES", () => {
    const known = new Set(CATEGORIES.map((c) => c.id));
    for (const t of TEMPLATES) {
      expect(known, `template ${t.slug} -> category ${t.category}`).toContain(
        t.category
      );
    }
  });

  it("every icon is a valid IconName", () => {
    for (const t of TEMPLATES) {
      expect(VALID_ICONS, `template ${t.slug} -> icon ${t.icon}`).toContain(
        t.icon
      );
    }
  });

  it("field ids and checkbox ids are unique within each template", () => {
    for (const t of TEMPLATES) {
      const fieldIds = t.fields.map((f) => f.id);
      expect(new Set(fieldIds).size, `${t.slug} fields`).toBe(fieldIds.length);
      const checkIds = t.checkboxes.map((c) => c.id);
      expect(new Set(checkIds).size, `${t.slug} checkboxes`).toBe(
        checkIds.length
      );
    }
  });

  it("default answers build a non-empty prompt with no leftover [BRACKET] placeholders", () => {
    for (const t of TEMPLATES) {
      const built = buildPrompt(t, defaultAnswers(t));
      expect(built.text.trim().length, `${t.slug} text`).toBeGreaterThan(0);
      expect(built.text, `${t.slug} placeholder`).not.toMatch(/\[[A-Z][A-Z_]+\]/);
    }
  });
});

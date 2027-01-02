import { describe, it, expect } from "vitest";
import { blurbFromBody, promptRowToCard, templateRowToCard } from "@/lib/community/map";

describe("blurbFromBody", () => {
  it("skips markdown headings and takes the first prose line", () => {
    expect(blurbFromBody("# Role\nYou are helpful.\n")).toBe("You are helpful.");
  });

  it("strips a leading bullet/quote marker", () => {
    expect(blurbFromBody("- first point\nmore")).toBe("first point");
  });

  it("truncates long lines with an ellipsis", () => {
    const out = blurbFromBody("x".repeat(200));
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(120);
  });

  it("falls back for empty bodies and strips a heading-only body", () => {
    expect(blurbFromBody("")).toBe("A community prompt.");
    expect(blurbFromBody("# Only heading")).toBe("Only heading");
  });
});

describe("promptRowToCard", () => {
  it("maps a public prompt row, deriving blurb from preview + carrying category/createdAt", () => {
    const card = promptRowToCard({
      share_slug: "abc",
      name: "My Prompt",
      preview: "# H\nHello there",
      category: "life",
      created_at: "2026-06-24T10:00:00Z",
      author_username: "nico",
      author_display_name: "Nico",
    });
    expect(card.objectType).toBe("prompt");
    expect(card.href).toBe("/prompts/abc");
    expect(card.blurb).toBe("Hello there");
    expect(card.category).toBe("life");
    expect(card.createdAt).toBe("2026-06-24T10:00:00Z");
    expect(card.author).toEqual({ username: "nico" });
  });

  it("omits the author when the row has no username", () => {
    const card = promptRowToCard({
      share_slug: "abc",
      name: "X",
      preview: "hi",
      category: null,
      created_at: "2026-06-24T10:00:00Z",
      author_username: null,
      author_display_name: null,
    });
    expect(card.author).toBeNull();
  });
});

describe("templateRowToCard", () => {
  it("uses the template's own blurb/icon/category, the /p/ href, and createdAt", () => {
    const card = templateRowToCard({
      share_slug: "t1",
      title: "Tmpl",
      category: "work",
      icon: "briefcase",
      tag: "Work",
      blurb: "Does work things.",
      created_at: "2026-06-24T10:00:00Z",
      author_username: null,
      author_display_name: null,
    });
    expect(card.objectType).toBe("template");
    expect(card.href).toBe("/p/t1");
    expect(card.icon).toBe("briefcase");
    expect(card.category).toBe("work");
    expect(card.blurb).toBe("Does work things.");
    expect(card.createdAt).toBe("2026-06-24T10:00:00Z");
  });
});

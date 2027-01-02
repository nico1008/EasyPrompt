import { describe, it, expect } from "vitest";
import { buildLibrary, filterLibrary, PRIMARY_FILTERS, isLibraryFilter } from "@/lib/library/list";
import { searchLibrary, type SearchableLibraryItem } from "@/lib/library/search";
import { mergeOwnedFavorites } from "@/lib/library/merge";
import {
  favoriteLibraryItemKey,
  ownedLibraryItemKey,
  parseLibraryItemKey,
  workspaceNameSchema,
} from "@/lib/workspaces/schema";

describe("library filters", () => {
  it("exposes all content types plus Favorites", () => {
    expect(PRIMARY_FILTERS.map((f) => f.id)).toEqual(["all", "templates", "prompts", "workflows", "favorites"]);
  });
  it("normalizes legacy status deep links by not recognizing them as filters", () => {
    for (const f of ["drafts", "published", "shared"]) expect(isLibraryFilter(f)).toBe(false);
    expect(isLibraryFilter("nope")).toBe(false);
  });
});

/* Fixtures are minimal row shapes (only the fields buildLibrary reads), cast
 * loosely since the DB Row types aren't exported. */
const nb = (over: Record<string, unknown> = {}) => ({
  id: "n1",
  owner_id: "o",
  name: "My Notebook",
  doc: {
    version: 1,
    title: "x",
    blocks: [
      { id: "b1", kind: "section", preset: "role", heading: "Role", body: "x", enabled: true, collapsed: false },
    ],
  },
  visibility: "private",
  share_slug: null,
  created_at: "2026-01-01",
  updated_at: "2026-06-10",
  ...over,
});
const ut = (over: Record<string, unknown> = {}) => ({
  id: "t1",
  owner_id: "o",
  slug: "s",
  title: "My Template",
  category: "writing",
  icon: "star",
  tag: null,
  blurb: null,
  intro: null,
  base_prompt: "x",
  fields: [{}, {}],
  checkboxes: [],
  is_public: false,
  visibility: "public",
  share_slug: "abc12345",
  created_at: "2026-01-01",
  updated_at: "2026-06-12",
  ...over,
});
const sp = (over: Record<string, unknown> = {}) => ({
  id: "p1",
  owner_id: "o",
  name: "My Prompt",
  source_kind: "catalog",
  catalog_slug: "weekly-meal-planner",
  user_template_id: null,
  answers: { fields: {}, checks: {} },
  generated_text: null,
  body: null,
  visibility: "private",
  share_slug: null,
  created_at: "2026-01-01",
  updated_at: "2026-06-11",
  ...over,
});
const wf = (over: Record<string, unknown> = {}) => ({
  id: "w1",
  owner_id: "o",
  title: "Launch Workflow",
  category: "writing",
  blurb: "Coordinate a launch.",
  overview: "Move from brief to launch.",
  time_label: "30 min",
  document: { version: 1, prerequisites: [], steps: [] },
  document_version: 1,
  revision: 1,
  visibility: "private",
  share_slug: null,
  source_kind: "blank",
  source_catalog_id: null,
  source_title_snapshot: null,
  created_at: "2026-01-01",
  updated_at: "2026-06-13",
  ...over,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const build = (input: any) => buildLibrary(input);

describe("buildLibrary", () => {
  it("normalizes notebooks + user_templates as Templates and saved_prompts as Prompts", () => {
    const items = build({ notebooks: [nb()], userTemplates: [ut()], prompts: [sp()] });
    expect(items.map((i) => i.objectType).sort()).toEqual(["prompt", "template", "template"]);
    const fromNb = items.find((i) => i.internal === "notebook");
    expect(fromNb?.objectType).toBe("template");
    expect(fromNb?.meta).toContain("1 block");
  });

  it("derives visibility + share slug from rows", () => {
    const items = build({ notebooks: [], userTemplates: [ut({ visibility: "public", share_slug: "abc12345" })], prompts: [] });
    expect(items[0].visibility).toBe("public");
    expect(items[0].shareSlug).toBe("abc12345");
  });

  it("sorts by updated_at desc", () => {
    const items = build({
      notebooks: [nb({ updated_at: "2026-06-01" })],
      userTemplates: [ut({ updated_at: "2026-06-20" })],
      prompts: [],
    });
    expect(items[0].internal).toBe("user_template");
  });

  it("links a catalog-sourced Prompt back to its Template", () => {
    const items = build({ notebooks: [], userTemplates: [], prompts: [sp()] });
    expect(items[0].source?.href).toBe("/templates/weekly-meal-planner");
  });

  it("keeps canonical owner views separate from every editor", () => {
    const items = build({
      notebooks: [nb()],
      userTemplates: [ut()],
      prompts: [sp()],
      workflows: [wf()],
    });
    const routes = Object.fromEntries(items.map((item) => [item.internal, item]));

    expect(routes.notebook).toMatchObject({
      primaryHref: "/my/notebooks/n1",
      editHref: "/my/notebooks/n1/edit",
    });
    expect(routes.user_template).toMatchObject({
      primaryHref: "/my/templates/t1",
      editHref: "/my/templates/t1/edit",
    });
    expect(routes.saved_prompt).toMatchObject({
      primaryHref: "/my/prompts/p1",
      editHref: "/my/prompts/p1/edit",
    });
    expect(routes.user_workflow).toMatchObject({
      primaryHref: "/my/workflows/w1",
      editHref: "/my/workflows/w1/edit",
    });
  });
});

describe("owned favorites", () => {
  it("merges a bookmark of owned public content into the owned card", () => {
    const owned = build({ notebooks: [], userTemplates: [ut()], prompts: [] });
    const target = { kind: "user_template" as const, key: "abc12345" };
    const favorite = { target, title: "My Template" };
    const merged = mergeOwnedFavorites(owned, [favorite]);

    expect(merged.externalFavorites).toEqual([]);
    expect(merged.favoriteTargetByOwnedKey.get(owned[0].key)).toEqual(target);
    expect(merged.favoriteKeysByOwnedKey.get(owned[0].key)).toEqual([
      favoriteLibraryItemKey(target),
    ]);
  });
});

describe("filterLibrary", () => {
  const items = build({
    notebooks: [nb({ visibility: "private", share_slug: "x1234567" })],
    userTemplates: [ut()],
    prompts: [sp()],
  });

  it("templates filter keeps only templates", () => {
    expect(filterLibrary(items, "templates").every((i) => i.objectType === "template")).toBe(true);
  });
  it("prompts filter keeps only prompts", () => {
    expect(filterLibrary(items, "prompts").every((i) => i.objectType === "prompt")).toBe(true);
    expect(filterLibrary(items, "prompts").length).toBe(1);
  });
  it("favorites is sourced separately (empty here)", () => {
    expect(filterLibrary(items, "favorites")).toEqual([]);
  });
});

const searchable = (overrides: Partial<SearchableLibraryItem>): SearchableLibraryItem => ({
  key: "one",
  title: "Launch brief",
  objectType: "template",
  meta: "Marketing - Jun 20, 2026",
  preview: "Plan a product launch for a new audience.",
  categoryLabel: "Marketing",
  sourceLabel: null,
  updatedAt: "2026-06-20T00:00:00Z",
  isFavorite: false,
  ...overrides,
});

describe("library search and workspaces", () => {
  const items = [
    searchable({ key: "launch", title: "Launch brief" }),
    searchable({ key: "retro", title: "Team retrospective", objectType: "prompt", preview: "Review the launch results.", updatedAt: "2026-06-22T00:00:00Z" }),
    searchable({ key: "favorite", title: "Research plan", preview: "Interview customers and synthesize findings.", isFavorite: true, updatedAt: "2026-06-21T00:00:00Z" }),
  ];

  it("ranks title matches above supporting-content matches", () => {
    expect(searchLibrary(items, { query: "launch", type: "all", sort: "recent" }).map((entry) => entry.key))
      .toEqual(["launch", "retro"]);
  });

  it("combines favorite and workspace filters", () => {
    expect(searchLibrary(items, { query: "", type: "favorite", sort: "recent" }).map((entry) => entry.key))
      .toEqual(["favorite"]);
    expect(searchLibrary(items, { query: "", type: "all", sort: "recent", workspaceItemKeys: new Set(["retro"]) }).map((entry) => entry.key))
      .toEqual(["retro"]);
  });

  it("uses validated stable keys for owned and favorite items", () => {
    const owned = ownedLibraryItemKey("saved_prompt", "11111111-1111-4111-8111-111111111111");
    expect(parseLibraryItemKey(owned)).toMatchObject({ scope: "owned", internal: "saved_prompt" });
    const favorite = favoriteLibraryItemKey({ kind: "catalog", key: "weekly-meal-planner" });
    expect(parseLibraryItemKey(favorite)).toEqual({ scope: "favorite", target: { kind: "catalog", key: "weekly-meal-planner" } });
    expect(workspaceNameSchema.safeParse("   ").success).toBe(false);
  });
});

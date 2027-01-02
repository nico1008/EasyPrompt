import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { bookmarkTargetSchema } from "@/lib/bookmarks/schema";
import { rowToBookmark, type BookmarkRow } from "@/lib/bookmarks/map";
import { TEMPLATES } from "@/data/templates";
import { EXAMPLE_PROMPTS } from "@/data/prompts";

function row(over: Partial<BookmarkRow> = {}): BookmarkRow {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    owner_id: "22222222-2222-2222-2222-222222222222",
    target_kind: "catalog",
    target_key: TEMPLATES[0].slug,
    created_at: "2026-01-01T00:00:00Z",
    ...over,
  };
}

describe("bookmarkTargetSchema", () => {
  it("accepts a catalog target with a key", () => {
    expect(bookmarkTargetSchema.safeParse({ kind: "catalog", key: "x" }).success).toBe(true);
  });

  it("accepts an example_prompt target", () => {
    expect(bookmarkTargetSchema.safeParse({ kind: "example_prompt", key: "x" }).success).toBe(true);
  });

  it("accepts public community Template and Prompt targets", () => {
    expect(bookmarkTargetSchema.safeParse({ kind: "user_template", key: "share-a" }).success).toBe(true);
    expect(bookmarkTargetSchema.safeParse({ kind: "user_prompt", key: "share-b" }).success).toBe(true);
  });
  it("accepts curated and community Workflow targets", () => {
    expect(bookmarkTargetSchema.safeParse({ kind: "catalog_workflow", key: "stable-id" }).success).toBe(true);
    expect(bookmarkTargetSchema.safeParse({ kind: "user_workflow", key: "share-id" }).success).toBe(true);
  });

  it("rejects an unknown kind or empty key", () => {
    expect(bookmarkTargetSchema.safeParse({ kind: "notebook", key: "x" }).success).toBe(false);
    expect(bookmarkTargetSchema.safeParse({ kind: "catalog", key: "  " }).success).toBe(false);
  });
});

describe("bookmark migrations", () => {
  it("allows curated example prompts in the database check constraint", () => {
    const sql = readFileSync(
      join(process.cwd(), "supabase", "migrations", "0018_prompt_bookmarks.sql"),
      "utf8"
    );

    expect(sql).toContain("drop constraint if exists bookmarks_target_kind_check");
    expect(sql).toContain("check (target_kind in ('catalog', 'example_prompt'))");
  });

  it("allows community targets without weakening owner-scoped RLS", () => {
    const migrationName = readdirSync(join(process.cwd(), "supabase", "migrations")).find((name) =>
      name.endsWith("_community_bookmarks.sql")
    );
    expect(migrationName).toBeDefined();
    const sql = readFileSync(join(process.cwd(), "supabase", "migrations", migrationName!), "utf8");
    const ownerPolicy = readFileSync(
      join(process.cwd(), "supabase", "migrations", "0005_ratings_bookmarks_notebooks.sql"),
      "utf8"
    );
    expect(sql).toContain("'user_template', 'user_prompt'");
    expect(ownerPolicy).toContain("using (auth.uid() = owner_id)");
    expect(ownerPolicy).toContain("with check (auth.uid() = owner_id)");
  });
});

describe("rowToBookmark", () => {
  it("resolves a known catalog slug to its template", () => {
    const b = rowToBookmark(row());
    expect(b.template?.slug).toBe(TEMPLATES[0].slug);
    expect(b.target).toEqual({ kind: "catalog", key: TEMPLATES[0].slug });
  });

  it("leaves template null for an unknown slug", () => {
    const b = rowToBookmark(row({ target_key: "__definitely-not-a-real-slug__" }));
    expect(b.template).toBeNull();
    expect(b.prompt).toBeNull();
  });

  it("resolves an example_prompt target to its prompt (not a template)", () => {
    const ex = EXAMPLE_PROMPTS[0];
    const b = rowToBookmark(row({ target_kind: "example_prompt", target_key: ex.slug }));
    expect(b.prompt?.slug).toBe(ex.slug);
    expect(b.template).toBeNull();
    expect(b.target).toEqual({ kind: "example_prompt", key: ex.slug });
  });
});

import { orderByInstalls, fetchInstalls } from "@/lib/skills/installs";
import { additionalKeys, sortSkills } from "@/lib/skills/popular";
import { skillEntry, skillGroup } from "@/lib/skills/discovery";
import { searchCatalog } from "@/lib/browse/search";
import { describe, expect, it, vi } from "vitest";
import { catalogKeys, parseSkill } from "@/lib/skills/catalog";
import { skillFromLink, skillSource } from "@/lib/skills/source";
import { bookmarkTargetSchema } from "@/lib/bookmarks/schema";
import { parseLibraryItemKey } from "@/lib/workspaces/schema";
import { activeBrowseDestination } from "@/lib/navigation";

describe("Skill references", () => {
  it("resolves official folders and files to the same public link", () => {
    const pdf = skillSource("pdf");
    expect(pdf?.href).toBe("/skills/pdf");
    expect(skillFromLink("https://github.com/anthropics/skills/tree/main/skills/pdf/")).toEqual(pdf);
    expect(skillFromLink("https://github.com/anthropics/skills/blob/main/skills/pdf/SKILL.md#usage")).toEqual(pdf);
    expect(activeBrowseDestination("/skills/pdf")).toBe("skills");
  });

  it("includes live folder names in home search without Skill bodies", () => {
    const entries = ["pdf", "frontend-design", "new-upstream-skill"].map(skillEntry);
    expect(searchCatalog(entries, "frontend design skill")[0].href).toBe("/skills/frontend-design");
    expect(searchCatalog(entries, "Claude skills")).toHaveLength(3);
    expect(skillGroup("pdf")).toBe("Documents");
    expect(skillGroup("new-upstream-skill")).toBe("Other");
    expect(entries[0]).not.toHaveProperty("description");
  });

  it("resolves agent directories, raw file links and branch roots", () => {
    const folder = "org/tools/main/.claude/skills/design";
    const raw = "https://raw.githubusercontent.com/org/tools/refs/heads/main/.claude/skills/design/SKILL.md";
    expect(skillFromLink(raw)?.key).toBe(folder);
    expect(skillFromLink("https://github.com/org/tools/tree/main/.claude/skills/design")?.key).toBe(folder);
    expect(skillFromLink("https://github.com/org/tools/blob/main/SKILL.md")?.key).toBe("org/tools/main");
    expect(bookmarkTargetSchema.safeParse({ kind: "skill", key: folder }).success).toBe(true);
    expect(skillFromLink("https://github.com/org/tools/tree/main/../private")).toBeNull();
    expect(skillFromLink("https://github.com/org/tools/blob/main/README.md")).toBeNull();
    expect(skillFromLink("https://github.com.example/org/tools/tree/main/design")).toBeNull();
  });

  it("keeps a public repository reference in a workspace", () => {
    const source = skillFromLink("https://github.com/Team/Tools/blob/main/design/SKILL.md");
    expect(source?.raw).toBe("https://raw.githubusercontent.com/team/tools/main/design/SKILL.md");
    expect(parseLibraryItemKey("favorite:skill:" + source?.key)).toEqual({
      scope: "favorite", target: { kind: "skill", key: "team/tools/main/design" },
    });
  });

  it.each(["https://example.com/test", "a/b", "../pdf", "a/b/main/../x", "a/b/main/%2F", "abc?x", "a\\b", "x".repeat(121)])("rejects invalid references %s", key => {
    expect(bookmarkTargetSchema.safeParse({ kind: "skill", key }).success).toBe(false);
  });

  it("discovers unique manifest entries and ignores external paths", () => {
    expect(catalogKeys({ plugins: [{ skills: ["./skills/pdf", "./skills/docx", "./skills/pdf", "../other"] }] })).toEqual(["docx", "pdf"]);
  });

  it("returns only metadata and rejects incomplete headers", () => {
    expect(parseSkill("pdf", "---\nname: pdf\ndescription: >-\n  Read\n  documents\n---\nBody")).toEqual({
      key: "pdf", title: "PDF", description: "Read documents",
    });
    expect(parseSkill("pdf", "---\nname: pdf\n---\nBody")).toBeNull();
    expect(parseSkill("pdf", "---\nname: x\ndescription: [\n---\n")).toBeNull();
  });
});

vi.mock("server-only", () => ({}));
it("reads the current Skill each time and distinguishes source outages from removal", async () => {
  const { readSkill } = await import("@/lib/skills/repo");
  const fetchMock = vi.fn().mockResolvedValueOnce(new Response("---\nname: report\ndescription: Read reports\n---\n"))
    .mockResolvedValueOnce(new Response("", { status: 404 })).mockResolvedValueOnce(new Response("", { status: 503 }));
  vi.stubGlobal("fetch", fetchMock);
  try {
    expect((await readSkill("report"))?.title).toBe("Report");
    expect(fetchMock).toHaveBeenCalledWith("https://raw.githubusercontent.com/anthropics/skills/main/skills/report/SKILL.md",
      expect.objectContaining({ cache: "no-store", redirect: "error" }));
    expect(await readSkill("report")).toBeNull();
    expect(await readSkill("report")).toBeUndefined();
    expect(await readSkill("../invalid")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  } finally {
    vi.unstubAllGlobals();
  }
});

describe("Unified Skills catalog", () => {
  const keys = additionalKeys;
  it("has ten distinct non-Anthropic references that import and bookmark unchanged", () => {
    expect(keys).toHaveLength(10);
    expect(new Set(keys).size).toBe(10);
    for (const key of keys) {
      const source = skillSource(key)!;
      expect(source.repository).not.toBe("anthropics/skills");
      expect(skillFromLink(source.file)?.key).toBe(key);
      expect(bookmarkTargetSchema.safeParse({ kind: "skill", key }).success).toBe(true);
      expect(skillEntry(key).href).toBe(source.href);
    }
  });

  it("finds each publisher and displays titles instead of paths", () => {
    const entries = [...keys, "pdf"].map(skillEntry);
    expect(searchCatalog(entries, "Anthropic").map(item => item.title)).toEqual(["PDF"]);
    expect(searchCatalog(entries, "Matt Pocock")).toHaveLength(4);
    expect(searchCatalog(entries, "Vercel Labs")).toHaveLength(2);
    expect(searchCatalog(entries, "HeyGen video")).toHaveLength(4);
    expect(entries.map(item => item.title)).toContain("HyperFrames CLI");
    expect(entries.map(item => item.title)).toContain("TDD");
    expect(entries.every(item => !item.title.includes("/"))).toBe(true);
  });

  it("sorts all sources together, leaving newly discovered Skills available", () => {
    const rows = ["pdf", "unknown", keys[0], "frontend-design", "academy-guide", "abc"].map(key => ({
      key, title: skillEntry(key).title, description: "",
    }));
    const original = rows.slice();
    const counts = { [keys[0]]: 50, "frontend-design": 30, pdf: 20, "academy-guide": 0 };
    const popular = orderByInstalls(rows, { updatedAt: "2026-12-31", counts });
    expect(orderByInstalls(rows, null)).toEqual(sortSkills(rows, "name"));
    expect(orderByInstalls(rows, { updatedAt: "2027-01-01", counts: { ...counts, pdf: 80 } })[0].key).toBe("pdf");
    expect(sortSkills(rows, "name").map(row => row.key)).toEqual([
      "abc", "academy-guide", "frontend-design", keys[0], "pdf", "unknown",
    ]);
    expect(sortSkills(popular, "popular").map(row => row.key)).toEqual([
      keys[0], "frontend-design", "pdf", "academy-guide", "abc", "unknown",
    ]);
    expect(sortSkills(popular.filter(row => row.key !== keys[0]), "popular")[0].key).toBe("frontend-design");
    expect(rows).toEqual(original);
  });

  it("keeps reachable Skills visible when the marketplace fails and a file disappears", async () => {
    const { readCatalog, readCatalogKeys } = await import("@/lib/skills/repo");
    const mock = vi.fn(async (url: string) => {
      if (url.endsWith(".json")) return new Response("", { status: 503 });
      if (url === skillSource(keys[0])?.raw) return new Response("", { status: 404 });
      return new Response("---\nname: example\ndescription: Test\n---\n");
    });
    vi.stubGlobal("fetch", mock);
    try {
      expect(await readCatalogKeys(new AbortController().signal)).toEqual({ keys, partial: true });
      expect(mock).toHaveBeenCalledTimes(1);
      const result = await readCatalog();
      expect(result.partial).toBe(true);
      expect(result.skills.map(skill => skill.key)).toEqual(keys.slice(1));
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("Skill popularity sync", () => {
  function mockRegistry(bad = "") {
    const mock = vi.fn(async (input: string, options: RequestInit) => {
      const url = new URL(input);
      expect(url.origin).toBe("https://skills.sh");
      expect(url.searchParams.get("view")).toBe("all-time");
      expect(options.redirect).toBe("error");
      expect(options.cache).toBe("no-store");
      expect(options.headers).toEqual({ Authorization: "Bearer test-only" });
      const source = url.searchParams.get("source")!;
      const page = Number(url.searchParams.get("page"));
      const catalog = additionalKeys.filter(key => key.startsWith(source + "/"));
      const first = source === "anthropics/skills";
      if (first && bad === "http") return new Response(null, { status: 429, headers: { "Retry-After": "90" } });
      const rows = first ? [page ? "pdf" : "new-entry"] : catalog.map(key => key.split("/").at(-1));
      const data = rows.map(slug => ({ source, slug, installs: page + 3 }));
      if (first && bad === "wrong") data[0].source = "other/repo";
      if (first && bad === "negative") data[0].installs = -10;
      if (first && bad === "duplicate") data.push(data[0]);
      return Response.json({ data, pagination: { page, hasMore: first && page === 0 && bad !== "single" } });
    });
    vi.stubGlobal("fetch", mock);
    return mock;
  }

  it("groups by repository and only retains keys and install totals", async () => {
    const mock = mockRegistry("single");
    try {
      const snapshot = await fetchInstalls("test-only");
      expect(mock).toHaveBeenCalledTimes(5);
      for (const key of additionalKeys) expect(snapshot.counts[key]).toBe(3);
      expect(snapshot.counts["new-entry"]).toBe(3);
      expect(JSON.stringify(snapshot)).not.toContain("test-only");
    } finally { vi.unstubAllGlobals(); }
  });

  it("reads the next page only when required", async () => {
    const mock = mockRegistry();
    try {
      expect((await fetchInstalls("test-only")).counts.pdf).toBe(4);
      expect(mock).toHaveBeenCalledTimes(6);
    } finally { vi.unstubAllGlobals(); }
  });

  it.each(["http", "wrong", "negative", "duplicate"])("rejects incomplete snapshots on %s", async bad => {
    mockRegistry(bad);
    try {
      await expect(fetchInstalls("test-only")).rejects.toThrow();
    } finally { vi.unstubAllGlobals(); }
  });
});

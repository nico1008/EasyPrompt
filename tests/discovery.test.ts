import { describe, expect, it } from "vitest";
import { defaults, discover, readSelection } from "@/lib/browse/discovery";
import { communityWorkflowToItem, workflowToItem } from "@/lib/browse/workflow";
import { catalogTemplateToItem, examplePromptToItem } from "@/lib/browse/map";
import { WORKFLOWS } from "@/data/workflows";
import { TEMPLATES } from "@/data/templates";
import { EXAMPLE_PROMPTS } from "@/data/prompts";
import { ICON_NAMES } from "@/components/iconNames";
import { glyphs } from "@/components/glyphs";

describe("catalog discovery", () => {
  const community = communityWorkflowToItem({
    id: "example", title: "Test outline", share_slug: "topic", time_label: "20 min", blurb: "Make a report",
    category: "work", author_username: "sample", updated_at: "2026-01-01", created_at: "2026-01-01",
  });
  const workflows = [...WORKFLOWS.map(workflowToItem), community];

  it("preserves separate community routes, creator names and bookmark identity", () => {
    const { results } = discover(workflows, { ...defaults, q: "sample report", source: "community" });
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ href: "/w/topic", steps: null, mix: null, bookmark: { kind: "user_workflow", key: "topic" } });
    expect(discover(workflows, defaults).results.at(-1)).toEqual(community);
  });
  it("counts source and query matches across the category switcher", () => {
    const { results, counts } = discover(workflows, { ...defaults, source: "community", category: "life", q: "outline" });
    expect(results).toHaveLength(0);
    expect(counts.get("work")).toBe(1);
    expect(counts.get("all")).toBe(1);
  });
  it("reads legacy filter URLs without applying impossible combinations", () => {
    const params = new URLSearchParams("category=work&source=community&filter=top&sort=foryou");
    expect(readSelection(params, "Workflows", ["work"])).toEqual({ ...defaults, category: "work", source: "community" });
    params.delete("source");
    expect(readSelection(params, "Templates", ["work"]).filter).toBe("top");
  });
  it("finds tasks and filenames, and never modifies the input array", () => {
    const templates = TEMPLATES.map(catalogTemplateToItem);
    const original = [...templates];
    expect(discover(templates, { ...defaults, q: "write a cover letter" }).results[0].slug).toBe("tailored-cover-letter");
    expect(discover(EXAMPLE_PROMPTS.map(examplePromptToItem), { ...defaults, q: "swe-cover-letter.md" }).results[0].slug).toBe("swe-cover-letter");
    discover(templates, { ...defaults, sort: "az" });
    expect(templates).toEqual(original);
  });
  it("resolves every content icon to a PNG cell", () => {
    expect(ICON_NAMES.every(name => name in glyphs)).toBe(true);
  });
});

import { describe, it, expect } from "vitest";
import { EXAMPLE_PROMPTS } from "@/data/prompts";
import { TEMPLATES } from "@/data/templates";
import type { CommunityCard } from "@/lib/community/map";
import {
  examplePromptToItem,
  communityPromptToItem,
  catalogTemplateToItem,
  communityTemplateToItem,
  byOriginThenRecency,
} from "@/lib/browse/map";

const communityPrompt: CommunityCard = {
  objectType: "prompt",
  slug: "deadbeef",
  title: "My Shared Prompt",
  blurb: "Does a thing.",
  icon: "letter",
  tag: "Community",
  category: "writing",
  href: "/prompts/deadbeef",
  author: { username: "nico" },
  createdAt: "2026-06-20T12:00:00Z",
};

const communityTemplate: CommunityCard = {
  ...communityPrompt,
  objectType: "template",
  slug: "cafef00d",
  href: "/p/cafef00d",
  category: "work",
};

describe("examplePromptToItem", () => {
  it("normalizes a curated prompt as a house item with inline body", () => {
    const p = EXAMPLE_PROMPTS[0];
    const item = examplePromptToItem(p);
    expect(item.origin).toBe("house");
    expect(item.creator).toEqual({ kind: "house" });
    expect(item.metricKind).toBe("example_prompt");
    expect(item.href).toBe(`/prompts/${p.slug}`);
    expect(item.fileName).toBe(`${p.slug}.md`);
    expect(item.body).toBe(p.body); // inline → instant Copy
    expect(item.bookmark).toEqual({ kind: "example_prompt", key: p.slug });
    expect(item.recency).toBe(p.added ?? 0);
  });
});

describe("communityPromptToItem", () => {
  it("normalizes a public prompt with no inline body and a real recency", () => {
    const item = communityPromptToItem(communityPrompt);
    expect(item.origin).toBe("community");
    expect(item.creator).toEqual({ kind: "community", author: communityPrompt.author });
    expect(item.metricKind).toBe("user_prompt");
    expect(item.href).toBe("/prompts/deadbeef");
    expect(item.fileName).toBe("my-shared-prompt.md");
    expect(item.body).toBeNull(); // lazily fetched on Copy
    expect(item.bookmark).toEqual({ kind: "user_prompt", key: communityPrompt.slug });
    expect(item.category).toBe("writing");
    expect(item.recency).toBe(Date.parse("2026-06-20T12:00:00Z"));
  });
});

describe("template items", () => {
  it("house template carries rating + question count", () => {
    const item = catalogTemplateToItem(TEMPLATES[0]);
    expect(item.origin).toBe("house");
    expect(item.metricKind).toBe("catalog");
    expect(item.showRating).toBe(true);
    expect(item.questionCount).toBeGreaterThan(0);
    expect(item.bookmark).toEqual({ kind: "catalog", key: TEMPLATES[0].slug });
  });

  it("community template has no rating/question count and uses the /p/ href", () => {
    const item = communityTemplateToItem(communityTemplate);
    expect(item.origin).toBe("community");
    expect(item.metricKind).toBe("user_template");
    expect(item.showRating).toBe(false);
    expect(item.questionCount).toBeNull();
    expect(item.href).toBe("/p/cafef00d");
    expect(item.bookmark).toEqual({ kind: "user_template", key: communityTemplate.slug });
  });
});

describe("byOriginThenRecency", () => {
  it("puts house before community regardless of timestamps", () => {
    const house = examplePromptToItem(EXAMPLE_PROMPTS[0]); // recency = small ordinal
    const comm = communityPromptToItem(communityPrompt); // recency = large epoch
    expect(byOriginThenRecency(house, comm)).toBeLessThan(0);
    expect(byOriginThenRecency(comm, house)).toBeGreaterThan(0);
  });

  it("orders within a bucket by true recency, newest first", () => {
    const older = communityPromptToItem({ ...communityPrompt, createdAt: "2026-01-01T00:00:00Z" });
    const newer = communityPromptToItem({ ...communityPrompt, createdAt: "2026-06-01T00:00:00Z" });
    expect(byOriginThenRecency(newer, older)).toBeLessThan(0);
  });
});

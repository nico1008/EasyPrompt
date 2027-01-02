import { describe, it, expect } from "vitest";
import { draftKey, serializeDraft, parseDraft, MAX_DRAFT_JSON } from "@/lib/drafts/draft";
import type { Answers } from "@/lib/buildPrompt";

const sample: Answers = { fields: { topic: "cats" }, checks: { concise: true } };

describe("draftKey", () => {
  it("namespaces per template", () => {
    expect(draftKey("meal-planner")).toBe("easyprompt.draft.meal-planner");
    expect(draftKey("a")).not.toBe(draftKey("b"));
  });
});

describe("serializeDraft / parseDraft", () => {
  it("round-trips valid answers", () => {
    const s = serializeDraft(sample);
    expect(s).not.toBeNull();
    expect(parseDraft(s)).toEqual(sample);
  });

  it("returns null for oversized payloads", () => {
    const huge: Answers = { fields: { big: "x".repeat(MAX_DRAFT_JSON + 1) }, checks: {} };
    expect(serializeDraft(huge)).toBeNull();
  });

  it("parses null/empty/corrupt input as null", () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft("")).toBeNull();
    expect(parseDraft("{not json")).toBeNull();
  });

  it("rejects the wrong shape", () => {
    expect(parseDraft(JSON.stringify({ fields: { a: 1 }, checks: {} }))).toBeNull();
    expect(parseDraft(JSON.stringify({ fields: {} }))).toBeNull();
  });

  it("rejects an oversized stored string before parsing", () => {
    expect(parseDraft("x".repeat(MAX_DRAFT_JSON + 1))).toBeNull();
  });
});

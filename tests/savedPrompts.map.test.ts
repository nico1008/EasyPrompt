import { describe, it, expect } from "vitest";
import { rowToTemplate, type UserTemplateRow } from "@/lib/userTemplates/map";
import { rowToAnswers } from "@/lib/savedPrompts/map";
import { buildPrompt, defaultAnswers, blankAnswers } from "@/lib/buildPrompt";
import { parseAnswers } from "@/lib/savedPrompts/schema";
import type { Template } from "@/data/types";

function row(overrides: Partial<UserTemplateRow> = {}): UserTemplateRow {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    owner_id: "22222222-2222-2222-2222-222222222222",
    slug: "my-template",
    title: "My Template",
    category: "writing",
    icon: "letter",
    tag: null,
    blurb: null,
    intro: null,
    base_prompt: "# Role\nYou are a helpful assistant.",
    fields: [{ id: "topic", type: "text", label: "Topic", prefix: "\n\n# Topic\n" }],
    checkboxes: [],
    is_public: false,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  } as UserTemplateRow;
}

describe("rowToTemplate", () => {
  it("hydrates a row into a Template the builder can run", () => {
    const t = rowToTemplate(row());
    expect(t.fields).toHaveLength(1);
    const built = buildPrompt(t, defaultAnswers(t));
    expect(built.text).toContain("You are a helpful assistant.");
  });

  it("falls back slug → id when slug is null", () => {
    const t = rowToTemplate(row({ slug: null }));
    expect(t.slug).toBe(row().id);
  });
});

describe("parseAnswers", () => {
  it("parses a valid answers JSON string", () => {
    const r = parseAnswers(JSON.stringify({ fields: { topic: "cats" }, checks: { x: true } }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.fields.topic).toBe("cats");
  });

  it("rejects malformed JSON", () => {
    expect(parseAnswers("{not json").ok).toBe(false);
  });

  it("rejects the wrong shape (missing checks, non-string field value)", () => {
    expect(parseAnswers(JSON.stringify({ fields: { a: 1 } })).ok).toBe(false);
  });
});

describe("rowToAnswers", () => {
  const template: Template = {
    ...rowToTemplate(row()),
    fields: [
      { id: "topic", type: "text", label: "Topic", prefix: "\n\n# Topic\n" },
      { id: "tone", type: "text", label: "Tone", prefix: "\n\n# Tone\n", default: "neutral" },
    ],
    checkboxes: [{ id: "concise", label: "Concise", injected_text: "Be concise." }],
  };

  it("hydrates stored answers for fields/checks that still exist", () => {
    const a = rowToAnswers(
      { answers: { fields: { topic: "cats" }, checks: { concise: true } } },
      template
    );
    expect(a.fields.topic).toBe("cats");
    expect(a.checks.concise).toBe(true);
  });

  it("leaves missing keys blank (never injects an authored default)", () => {
    const a = rowToAnswers({ answers: { fields: { topic: "cats" }, checks: {} } }, template);
    expect(a.fields.tone).toBe(""); // has default "neutral" — NOT injected on open
    expect(a.checks.concise).toBe(false);
  });

  it("prunes stale keys for fields/checks no longer on the template", () => {
    const a = rowToAnswers(
      {
        answers: {
          fields: { topic: "cats", removed_field: "ghost" },
          checks: { concise: true, removed_check: true },
        },
      },
      template
    );
    expect(a.fields).not.toHaveProperty("removed_field");
    expect(a.checks).not.toHaveProperty("removed_check");
    expect(a.fields.topic).toBe("cats");
  });

  it("falls back to a blank answer set when the stored answers are malformed", () => {
    const a = rowToAnswers({ answers: { fields: { topic: 1 } } }, template);
    expect(a).toEqual(blankAnswers(template));
  });

  it("falls back to a blank answer set when answers are null/missing", () => {
    expect(rowToAnswers({ answers: null }, template)).toEqual(blankAnswers(template));
  });
});

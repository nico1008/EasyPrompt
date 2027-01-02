import { describe, expect, it } from "vitest";
import type { TemplateDefinition } from "@/lib/templates/model";
import {
  compatibleDraftAnswers,
  durableFillKey,
  FILL_DRAFT_MAX_AGE_MS,
  makeFillDraft,
  newestFillDraft,
  parseFillDraft,
  readActiveFill,
  templateRevisionKey,
  writeDurableFillDraft,
} from "@/lib/templates/fillDraft";

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get length() { return values.size; },
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    key: (index: number) => [...values.keys()][index] ?? null,
  };
}

function template(revision = 1): TemplateDefinition {
  return {
    identity: { template_key: "curated:draft", source_kind: "curated" },
    metadata: { title: "Draft", outcome: "", category: "writing", icon: "star", slug: "draft" },
    document: {
      schema_version: 1,
      form_groups: [],
      blocks: [
        { id: "topic", kind: "input", input_type: "short_text", label: "Topic", required: false, prompt_prefix: "", enabled: true },
        { id: "examples", kind: "optional_toggle", label: "Examples", injected_text: "Examples", enabled: true },
      ],
    },
    revision: { template_key: "curated:draft", source_kind: "curated", content_revision: revision },
    publication: { visibility: "public" },
    provenance: { source_surface: "curated_catalog" },
    capabilities: { can_edit: false, can_publish: false, can_remix: true },
  };
}

describe("Template fill drafts", () => {
  it("keeps sign-in returns independent from manual drafts and consumes each only once", () => {
    const storage = memoryStorage();
    const t = template();
    writeDurableFillDraft(storage, t, { topic: "manual" });
    writeDurableFillDraft(storage, t, { topic: "one" }, "first");
    writeDurableFillDraft(storage, t, { topic: "two" }, "second");
    expect(newestFillDraft(storage, t.identity.template_key)?.answers.topic).toBe("manual");
    expect(readActiveFill(storage, template(2), "first")).toBeNull();
    expect(readActiveFill(storage, t, "first")?.answers.topic).toBe("one");
    expect(readActiveFill(storage, t, "first")).toBeNull();
    expect(readActiveFill(storage, t, "second")?.answers.topic).toBe("two");
    expect(storage.length).toBe(1);
    expect(storage.key(0)).toBe(durableFillKey(t));
  });

  it("reads a valid large draft back after a successful write", () => {
    const storage = memoryStorage();
    const t = template();
    const answers: Record<string, string> = {};
    for (let n = 0; n < 7; n++) {
      const id = "topic" + n;
      t.document.blocks.push({ ...t.document.blocks[0], id });
      answers[id] = "x".repeat(4000);
    }
    expect(writeDurableFillDraft(storage, t, answers)).toBe("saved");
    expect(newestFillDraft(storage, t.identity.template_key)?.answers).toEqual(answers);
  });

  it("skips removed choices and disabled fields on revision changes", () => {
    const draft = makeFillDraft(template(), { topic: "Old", examples: true });
    const next = template(2);
    const topic = next.document.blocks[0];
    if (topic.kind !== "input") throw new Error("Expected input");
    topic.input_type = "single_choice";
    topic.options = ["New", "Other"];
    next.document.blocks[1].enabled = false;
    expect(compatibleDraftAnswers(draft, next)).toEqual({ answers: {}, restored: 0, skipped: 2 });
  });

  it("offers a valid draft alongside expired or malformed ones", () => {
    const storage = memoryStorage({ [durableFillKey(template())]: "invalid" });
    storage.setItem(durableFillKey(template(2)), JSON.stringify(makeFillDraft(template(2), { topic: "valid" })));
    expect(newestFillDraft(storage, template().identity.template_key)?.answers.topic).toBe("valid");
    expect(storage.length).toBe(1);
  });

  it("reports blocked storage without promising a sign-in return", () => {
    expect(writeDurableFillDraft(null, template(), {}, "first")).toBe("storage_failed");
    expect(readActiveFill(null, template())).toBeNull();
    expect(newestFillDraft(null, template().identity.template_key)).toBeNull();
  });

  it("keys drafts by exact revision", () => {
    expect(templateRevisionKey(template(1))).not.toBe(templateRevisionKey(template(2)));
  });

  it("expires durable drafts after 30 days", () => {
    const draft = makeFillDraft(template(), { topic: "A", examples: true });
    expect(parseFillDraft(JSON.stringify(draft), Date.parse(draft.saved_at) + FILL_DRAFT_MAX_AGE_MS + 1)).toBeNull();
  });

  it("restores only stable IDs with matching input kinds", () => {
    const draft = makeFillDraft(template(), { topic: "A", examples: true, removed: "old" });
    draft.input_types.removed = "input";
    const next = template(2);
    next.document.blocks[1] = { id: "examples", kind: "input", input_type: "short_text", label: "Examples", required: false, prompt_prefix: "", enabled: true };
    expect(compatibleDraftAnswers(draft, next)).toEqual({ answers: { topic: "A" }, restored: 1, skipped: 2 });
  });

  it("refuses durable writes above the shared local draft budget", () => {
    const storage = memoryStorage({ "easyprompt.creator.large": "x".repeat(2 * 1024 * 1024) });
    expect(writeDurableFillDraft(storage, template(), { topic: "A" })).toBe("too_large");
  });
});

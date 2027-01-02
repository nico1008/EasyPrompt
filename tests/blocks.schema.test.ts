import { describe, it, expect } from "vitest";
import {
  blockDocSchema,
  blockDocSaveError,
  parseBlockDoc,
  validateBlockDoc,
  MAX_NOTEBOOK_JSON,
} from "@/lib/blocks/schema";
import { emptyBlockDoc, newSectionBlock } from "@/lib/blocks/defaults";
import { blockDocFromTemplate, splitMarkdownSections } from "@/lib/blocks/fromTemplate";
import { buildPromptFromBlocks } from "@/lib/buildPrompt";
import type { BlockDoc } from "@/lib/blocks/types";
import type { Template } from "@/data/types";

const validDoc: BlockDoc = {
  version: 1,
  title: "My notebook",
  blocks: [
    { id: "a", kind: "section", preset: "role", heading: "Role", body: "You are X.", enabled: true, collapsed: false },
    {
      id: "b",
      kind: "variable",
      field: { id: "topic", type: "text", label: "Topic", prefix: "\n\n# Topic\n" },
      value: "cats",
      enabled: true,
      collapsed: false,
    },
  ],
};

describe("blockDocSchema / parseBlockDoc", () => {
  it("round-trips a valid doc through JSON", () => {
    const r = parseBlockDoc(JSON.stringify(validDoc));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.blocks).toHaveLength(2);
  });

  it("accepts emptyBlockDoc()", () => {
    expect(blockDocSchema.safeParse(emptyBlockDoc("x")).success).toBe(true);
  });

  it("rejects a wrong version", () => {
    expect(validateBlockDoc({ ...validDoc, version: 2 }).ok).toBe(false);
  });

  it("rejects a malformed variable block (bad field)", () => {
    const bad = {
      ...validDoc,
      blocks: [{ id: "b", kind: "variable", field: { id: "x" }, value: "", enabled: true, collapsed: false }],
    };
    expect(validateBlockDoc(bad).ok).toBe(false);
  });

  it("rejects duplicate block ids", () => {
    const dup = { ...validDoc, blocks: [validDoc.blocks[0], { ...validDoc.blocks[0] }] };
    const r = validateBlockDoc(dup);
    expect(r.ok).toBe(false);
  });

  it("rejects an oversized JSON string", () => {
    const big = "x".repeat(MAX_NOTEBOOK_JSON + 1);
    expect(parseBlockDoc(big).ok).toBe(false);
  });

  it("rejects malformed JSON", () => {
    expect(parseBlockDoc("{not json").ok).toBe(false);
  });

  it("rejects a doc with too many blocks", () => {
    const many = { ...validDoc, blocks: Array.from({ length: 61 }, (_, i) => ({ ...newSectionBlock("context"), id: `s${i}` })) };
    expect(validateBlockDoc(many).ok).toBe(false);
  });
});

describe("blockDocSaveError", () => {
  it("rejects blank, heading-only, disabled, and utility-only Templates", () => {
    expect(blockDocSaveError({ version: 1, title: "", blocks: [] })).toBeTruthy();
    expect(blockDocSaveError(emptyBlockDoc("Only a title"))).toBeTruthy();
    expect(blockDocSaveError({
      version: 1,
      title: "Utilities",
      blocks: [
        { id: "n", kind: "note", text: "author note", enabled: true, collapsed: false },
        { id: "d", kind: "divider", enabled: true, collapsed: false },
        { ...validDoc.blocks[0], enabled: false },
      ],
    })).toBeTruthy();
  });

  it("accepts real prompt content or a reusable input", () => {
    expect(blockDocSaveError(validDoc)).toBeNull();
    expect(blockDocSaveError({
      version: 1,
      title: "Input Template",
      blocks: [{
        id: "v",
        kind: "variable",
        field: { id: "topic", type: "text", label: "Topic", prefix: "# Topic\n" },
        value: "",
        enabled: true,
        collapsed: false,
      }],
    })).toBeNull();
  });
});

describe("splitMarkdownSections", () => {
  it("splits on top-level # headings and keeps ## subs in the body", () => {
    const secs = splitMarkdownSections("# Role\nYou are X.\n## Tone\nfriendly\n# Task\nDo it.");
    expect(secs).toHaveLength(2);
    expect(secs[0].heading).toBe("Role");
    expect(secs[0].body).toContain("## Tone");
    expect(secs[1].heading).toBe("Task");
  });

  it("captures pre-heading text as a headingless chunk", () => {
    const secs = splitMarkdownSections("intro line\n# Role\nbody");
    expect(secs[0].heading).toBe("");
    expect(secs[0].body).toBe("intro line");
  });
});

describe("blockDocFromTemplate", () => {
  const template: Template = {
    id: "fix",
    slug: "fixture",
    category: "work",
    tag: "Work",
    icon: "briefcase",
    seo_title: "Fixture Template",
    seo_description: "desc",
    blurb: "blurb",
    intro: "intro",
    uses: "1.0k",
    base_prompt: "# Role\nYou are a helpful assistant.\n\n# Goal\nHelp the user.",
    fields: [{ id: "topic", type: "text", label: "Topic", prefix: "\n\n# Topic\n" }],
    checkboxes: [{ id: "ex", label: "Examples", injected_text: "\n\n# Output\nAdd examples.", default: true }],
  };

  it("seeds content, a variable per field, and an optional toggle per checkbox", () => {
    const d = blockDocFromTemplate(template);
    const sections = d.blocks.filter((b) => b.kind === "section");
    const vars = d.blocks.filter((b) => b.kind === "variable");
    const toggles = d.blocks.filter((b) => b.kind === "optional_toggle");
    expect(sections.length).toBe(2); // Role, Goal
    expect(vars.length).toBe(1);
    expect(toggles.length).toBe(1);
    expect(d.blocks.every((b) => b.id)).toBe(true);
  });

  it("produces a doc the assembler turns into a non-empty prompt", () => {
    const d = blockDocFromTemplate(template);
    // fill the seeded variable so it contributes
    const v = d.blocks.find((b) => b.kind === "variable");
    if (v && v.kind === "variable") v.value = "AI";
    const built = buildPromptFromBlocks(d);
    expect(built.text).toContain("You are a helpful assistant.");
    expect(built.text).toContain("Help the user.");
    expect(built.text).toContain("AI");
  });

  it("infers presets from headings", () => {
    const d = blockDocFromTemplate(template);
    const role = d.blocks.find((b) => b.kind === "section" && b.heading === "Role");
    expect(role?.kind === "section" && role.preset).toBe("role");
  });
});

import { describe, it, expect } from "vitest";
import { buildPromptFromBlocks } from "@/lib/buildPrompt";
import type {
  BlockDoc,
  DividerBlock,
  NoteBlock,
  SectionBlock,
  VariableBlock,
} from "@/lib/blocks/types";

function section(over: Partial<SectionBlock> = {}): SectionBlock {
  return {
    id: over.id ?? `s-${Math.random().toString(36).slice(2)}`,
    kind: "section",
    preset: "context",
    heading: "Heading",
    body: "Body text.",
    enabled: true,
    collapsed: false,
    ...over,
  };
}

function variable(over: Partial<VariableBlock> = {}): VariableBlock {
  return {
    id: over.id ?? `v-${Math.random().toString(36).slice(2)}`,
    kind: "variable",
    field: { id: "topic", type: "text", label: "Topic", prefix: "\n\n# Topic\n" },
    value: "cats",
    enabled: true,
    collapsed: false,
    ...over,
  };
}

function note(over: Partial<NoteBlock> = {}): NoteBlock {
  return {
    id: over.id ?? `n-${Math.random().toString(36).slice(2)}`,
    kind: "note",
    text: "internal reminder",
    enabled: true,
    collapsed: false,
    ...over,
  };
}

function divider(over: Partial<DividerBlock> = {}): DividerBlock {
  return {
    id: over.id ?? `d-${Math.random().toString(36).slice(2)}`,
    kind: "divider",
    enabled: true,
    collapsed: false,
    ...over,
  };
}

function doc(blocks: BlockDoc["blocks"]): BlockDoc {
  return { version: 1, title: "Test", blocks };
}

describe("buildPromptFromBlocks", () => {
  it("preserves document order", () => {
    const built = buildPromptFromBlocks(
      doc([
        section({ heading: "Role", body: "You are X." }),
        section({ heading: "Context", body: "Some bg." }),
      ])
    );
    expect(built.text).toBe("# Role\nYou are X.\n\n# Context\nSome bg.");
  });

  it("emits headings as muted segments and variable values as `acc`", () => {
    const built = buildPromptFromBlocks(
      doc([section({ heading: "Role", body: "You are X." }), variable({ value: "cats" })])
    );
    const head = built.segments.find((s) => s.text === "# Role");
    expect(head?.kind).toBe("mute");
    const acc = built.segments.find((s) => s.kind === "acc");
    expect(acc?.text).toBe("cats");
    expect(built.text).toContain("# Topic\ncats");
  });

  it("smart exclusion: disabled blocks are omitted", () => {
    const built = buildPromptFromBlocks(
      doc([
        section({ heading: "Role", body: "Keep me." }),
        section({ heading: "Secret", body: "Drop me.", enabled: false }),
      ])
    );
    expect(built.text).toContain("Keep me.");
    expect(built.text).not.toContain("Drop me.");
    expect(built.text).not.toContain("# Secret");
  });

  it("smart exclusion: empty sections and blank variables are skipped", () => {
    const built = buildPromptFromBlocks(
      doc([
        section({ heading: "Role", body: "Hi." }),
        section({ heading: "", body: "" }),
        variable({ value: "   " }),
      ])
    );
    expect(built.text).toBe("# Role\nHi.");
  });

  it("counts total/answered/skipped over blocks", () => {
    const built = buildPromptFromBlocks(
      doc([
        section({ heading: "Role", body: "Hi." }),
        section({ heading: "X", body: "", enabled: false }),
        variable({ value: "" }),
      ])
    );
    expect(built.total).toBe(3);
    expect(built.answered).toBe(1);
    expect(built.skipped).toBe(2);
  });

  it("reuses the token/kb conventions from buildPrompt", () => {
    const built = buildPromptFromBlocks(doc([section({ heading: "Role", body: "Hi." })]));
    expect(built.tokens).toBe(Math.max(1, Math.ceil(built.text.length / 4)));
    expect(built.kb).toMatch(/^\d+\.\d$/);
  });

  it("`.text` equals the concatenation of all segment texts", () => {
    const built = buildPromptFromBlocks(
      doc([section({ heading: "Role", body: "Hi." }), variable({ value: "cats" })])
    );
    expect(built.text).toBe(built.segments.map((s) => s.text).join(""));
  });

  it("a markdown section with no heading emits just its body", () => {
    const built = buildPromptFromBlocks(
      doc([section({ preset: "markdown", heading: "", body: "Just prose." })])
    );
    expect(built.text).toBe("Just prose.");
  });

  it("note blocks are never added to the prompt, even when enabled", () => {
    const built = buildPromptFromBlocks(
      doc([section({ heading: "Role", body: "Hi." }), note({ text: "TODO: tighten this" })])
    );
    expect(built.text).toBe("# Role\nHi.");
    expect(built.text).not.toContain("TODO");
  });

  it("notes are excluded from the total/answered counts", () => {
    const built = buildPromptFromBlocks(
      doc([section({ heading: "Role", body: "Hi." }), note(), note()])
    );
    expect(built.total).toBe(1);
    expect(built.answered).toBe(1);
    expect(built.skipped).toBe(0);
  });

  it("an enabled divider emits a `---` rule between sections; disabled is omitted", () => {
    const on = buildPromptFromBlocks(
      doc([
        section({ heading: "Role", body: "Hi." }),
        divider(),
        section({ heading: "Task", body: "Do it." }),
      ])
    );
    expect(on.text).toBe("# Role\nHi.\n\n---\n\n# Task\nDo it.");

    const off = buildPromptFromBlocks(
      doc([
        section({ heading: "Role", body: "Hi." }),
        divider({ enabled: false }),
        section({ heading: "Task", body: "Do it." }),
      ])
    );
    expect(off.text).toBe("# Role\nHi.\n\n# Task\nDo it.");
  });

  it("dividers are structural — not counted in total/answered", () => {
    const built = buildPromptFromBlocks(
      doc([section({ heading: "Role", body: "Hi." }), divider()])
    );
    expect(built.total).toBe(1);
    expect(built.answered).toBe(1);
  });
});

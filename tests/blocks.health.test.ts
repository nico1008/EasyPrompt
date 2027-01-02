import { describe, it, expect } from "vitest";
import { analyzeDoc } from "@/lib/blocks/health";
import { buildPromptFromBlocks } from "@/lib/buildPrompt";
import type {
  Block,
  BlockDoc,
  BlockPreset,
  DividerBlock,
  NoteBlock,
  SectionBlock,
  VariableBlock,
} from "@/lib/blocks/types";

let n = 0;
const id = () => `b${n++}`;

function section(preset: BlockPreset, body: string, over: Partial<SectionBlock> = {}): SectionBlock {
  return {
    id: id(),
    kind: "section",
    preset,
    heading: preset,
    body,
    enabled: true,
    collapsed: false,
    ...over,
  };
}
function variable(over: Partial<VariableBlock> = {}): VariableBlock {
  return {
    id: id(),
    kind: "variable",
    field: { id: id(), type: "text", label: "X", prefix: "\n\n# X\n" },
    value: "v",
    enabled: true,
    collapsed: false,
    ...over,
  };
}
function note(over: Partial<NoteBlock> = {}): NoteBlock {
  return { id: id(), kind: "note", text: "hi", enabled: true, collapsed: false, ...over };
}
function divider(over: Partial<DividerBlock> = {}): DividerBlock {
  return { id: id(), kind: "divider", enabled: true, collapsed: false, ...over };
}
function doc(blocks: Block[]): BlockDoc {
  return { version: 1, title: "T", blocks };
}
function analyze(blocks: Block[]) {
  const d = doc(blocks);
  return analyzeDoc(d, buildPromptFromBlocks(d));
}
const ids = (h: ReturnType<typeof analyze>) => h.warnings.map((w) => w.id);

describe("analyzeDoc", () => {
  it("flags an empty prompt", () => {
    const h = analyze([section("role", "", { heading: "" })]);
    expect(ids(h)).toContain("empty");
    expect(ids(h)).toContain("empty-sections");
  });

  it("warns when there is no objective but content exists", () => {
    const h = analyze([section("role", "You are X.")]);
    expect(ids(h)).toContain("no-objective");
    expect(ids(h)).not.toContain("empty");
  });

  it("clears role/objective warnings once both are present", () => {
    const h = analyze([section("role", "You are X."), section("task", "Do the thing.")]);
    expect(ids(h)).not.toContain("no-role");
    expect(ids(h)).not.toContain("no-objective");
  });

  it("counts blank enabled variables", () => {
    const h = analyze([section("task", "Do it."), variable({ value: "" }), variable({ value: "" })]);
    const w = h.warnings.find((x) => x.id === "blank-variables");
    expect(w?.message).toContain("2 inputs");
  });

  it("flags duplicate headings", () => {
    const h = analyze([
      section("task", "a", { heading: "Same" }),
      section("context", "b", { heading: "Same" }),
    ]);
    expect(ids(h)).toContain("dup-headings");
  });

  it("does not treat notes or dividers as empty sections", () => {
    const h = analyze([section("task", "Do it."), note({ text: "" }), divider()]);
    expect(ids(h)).not.toContain("empty-sections");
  });

  it("scores completeness across the checklist", () => {
    const empty = analyze([section("markdown", "just prose", { heading: "" })]);
    expect(empty.score).toBe(0);

    const full = analyze([
      section("role", "r"),
      section("task", "t"),
      section("context", "c"),
      section("output", "o"),
      section("examples", "e"),
    ]);
    expect(full.score).toBe(100);
    expect(full.checks.every((c) => c.done)).toBe(true);
  });

  it("accepts a persona block in place of role for the role check", () => {
    const h = analyze([section("persona", "A witty editor."), section("task", "Do it.")]);
    expect(h.checks.find((c) => c.id === "role")?.done).toBe(true);
    expect(ids(h)).not.toContain("no-role");
  });

  it("does not credit a heading-only section (empty body) as covered", () => {
    const h = analyze([section("role", "", { heading: "Role" }), section("task", "Do it.")]);
    expect(h.checks.find((c) => c.id === "role")?.done).toBe(false);
  });

  it("reports a qualitative status, not just a coverage score", () => {
    expect(analyze([section("markdown", "", { heading: "" })]).status).toBe("empty");
    // content but no objective
    expect(analyze([section("role", "You are X.")]).status).toBe("needs-objective");
    // a short, focused prompt with an objective is "ready" regardless of coverage
    const ready = analyze([section("task", "Summarise the text in 3 bullets.")]);
    expect(ready.status).toBe("ready");
    expect(ready.score).toBeLessThan(100);
  });
});

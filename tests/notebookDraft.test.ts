import { describe, it, expect } from "vitest";
import {
  notebookDraftKey,
  serializeNotebookDraft,
  parseNotebookDraft,
} from "@/lib/drafts/notebookDraft";
import { MAX_NOTEBOOK_JSON } from "@/lib/blocks/schema";
import { emptyBlockDoc } from "@/lib/blocks/defaults";
import type { BlockDoc } from "@/lib/blocks/types";

const sample: BlockDoc = {
  version: 1,
  title: "Draft",
  blocks: [
    { id: "a", kind: "section", preset: "role", heading: "Role", body: "You are X.", enabled: true, collapsed: false },
  ],
};

describe("notebookDraftKey", () => {
  it("namespaces per notebook id", () => {
    expect(notebookDraftKey("new")).toBe("easyprompt.notebook.new");
    expect(notebookDraftKey("a")).not.toBe(notebookDraftKey("b"));
  });
});

describe("serializeNotebookDraft / parseNotebookDraft", () => {
  it("round-trips a valid doc", () => {
    const s = serializeNotebookDraft(sample);
    expect(s).not.toBeNull();
    expect(parseNotebookDraft(s)).toEqual(sample);
  });

  it("round-trips emptyBlockDoc()", () => {
    const d = emptyBlockDoc("x");
    expect(parseNotebookDraft(serializeNotebookDraft(d))).toEqual(d);
  });

  it("returns null for oversized payloads", () => {
    const huge: BlockDoc = {
      version: 1,
      title: "big",
      blocks: [
        { id: "a", kind: "section", preset: "markdown", heading: "", body: "x".repeat(MAX_NOTEBOOK_JSON + 1), enabled: true, collapsed: false },
      ],
    };
    expect(serializeNotebookDraft(huge)).toBeNull();
  });

  it("parses null/empty/corrupt input as null", () => {
    expect(parseNotebookDraft(null)).toBeNull();
    expect(parseNotebookDraft("")).toBeNull();
    expect(parseNotebookDraft("{not json")).toBeNull();
  });

  it("rejects the wrong shape", () => {
    expect(parseNotebookDraft(JSON.stringify({ version: 2, title: "", blocks: [] }))).toBeNull();
    expect(parseNotebookDraft(JSON.stringify({ blocks: [] }))).toBeNull();
  });

  it("rejects duplicate block ids", () => {
    const dup = { ...sample, blocks: [sample.blocks[0], { ...sample.blocks[0] }] };
    expect(parseNotebookDraft(JSON.stringify(dup))).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { savedPromptEditMode } from "@/lib/savedPrompts/presentation";

describe("saved Prompt presentation", () => {
  it("edits legacy answer-only Prompts while frozen generated Prompts edit independently", () => {
    expect(savedPromptEditMode({ source_kind: "catalog", body: null }, true)).toBe("answers");
    expect(savedPromptEditMode({ source_kind: "user", body: "# Frozen" }, true)).toBe("body");
  });

  it("edits standalone Prompt markdown under the explicit edit route", () => {
    expect(savedPromptEditMode({ source_kind: "manual", body: "# Prompt" }, false)).toBe("body");
    expect(savedPromptEditMode({ source_kind: "import", body: "# Imported" }, false)).toBe("body");
  });

  it("falls back to a frozen body when the source Template is gone", () => {
    expect(savedPromptEditMode({ source_kind: "catalog", body: "# Frozen" }, false)).toBe("body");
    expect(savedPromptEditMode({ source_kind: "user", body: null }, false)).toBe("unavailable");
  });
});

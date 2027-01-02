import { describe, it, expect } from "vitest";
import { objectMeta } from "@/lib/library/objectMeta";
import { ICON_NAMES } from "@/components/iconNames";

describe("objectMeta", () => {
  it("gives Templates a form glyph + indigo tone", () => {
    const m = objectMeta("template");
    expect(m).toEqual({ icon: "list", label: "Template", tone: "obj-template" });
  });

  it("gives Prompts a terminal glyph + prompt tone", () => {
    const m = objectMeta("prompt");
    expect(m).toEqual({ icon: "code", label: "Prompt", tone: "obj-prompt" });
  });

  it("uses real icons from the vocabulary", () => {
    expect(ICON_NAMES).toContain(objectMeta("template").icon);
    expect(ICON_NAMES).toContain(objectMeta("prompt").icon);
  });
});

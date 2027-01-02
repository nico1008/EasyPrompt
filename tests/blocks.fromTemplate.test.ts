import { describe, it, expect } from "vitest";
import { blockDocFromTemplate } from "@/lib/blocks/fromTemplate";
import type { Template } from "@/data/types";
import type { OptionalToggleBlock, VariableBlock } from "@/lib/blocks/types";

const template: Template = {
  id: "t1",
  slug: "demo",
  category: "writing",
  tag: "Demo",
  icon: "check",
  seo_title: "Demo Prompt",
  seo_description: "d",
  blurb: "b",
  intro: "i",
  uses: "1k",
  base_prompt: "# Role\nYou are helpful.",
  fields: [
    { id: "topic", type: "text", label: "Topic", prefix: "\n\n# Topic\n", default: "" },
    { id: "tone", type: "select", label: "Tone", options: ["Warm", "Formal"], prefix: "\n\n# Tone\n", default: "Warm" },
  ],
  checkboxes: [
    { id: "cta", label: "Call to action", injected_text: "\n\n# CTA\nAdd a CTA.", default: false },
  ],
};

const vars = (d: ReturnType<typeof blockDocFromTemplate>) =>
  d.blocks.filter((b): b is VariableBlock => b.kind === "variable");
const cta = (d: ReturnType<typeof blockDocFromTemplate>) =>
  d.blocks.find((b): b is OptionalToggleBlock => b.kind === "optional_toggle" && b.label === "Call to action");

describe("blockDocFromTemplate", () => {
  it("seeds variable values + checkbox state from template defaults when no answers given", () => {
    const d = blockDocFromTemplate(template);
    expect(vars(d).find((v) => v.field.id === "topic")?.value).toBe("");
    expect(vars(d).find((v) => v.field.id === "tone")?.value).toBe("Warm");
    expect(cta(d)?.enabled).toBe(true);
    expect(cta(d)?.suggestedSelected).toBe(false);
  });

  it("carries in-progress answers into the seeded blocks (the form→builder bridge)", () => {
    const d = blockDocFromTemplate(template, {
      fields: { topic: "cats", tone: "Formal" },
      checks: { cta: true },
    });
    expect(vars(d).find((v) => v.field.id === "topic")?.value).toBe("cats");
    expect(vars(d).find((v) => v.field.id === "tone")?.value).toBe("Formal");
    expect(cta(d)?.suggestedSelected).toBe(true);
  });

  it("leaves missing answer keys empty when explicit answers are supplied", () => {
    const d = blockDocFromTemplate(template, { fields: {}, checks: {} });
    expect(vars(d).find((v) => v.field.id === "tone")?.value).toBe("");
  });
});

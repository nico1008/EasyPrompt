import { describe, it, expect } from "vitest";
import {
  validateUserTemplate,
  type UserTemplateInput,
} from "@/lib/userTemplates/validate";
import { CATEGORIES } from "@/data/templates";
import { ICON_NAMES } from "@/components/iconNames";

/* eslint-disable @typescript-eslint/no-explicit-any */
function base(overrides: Partial<UserTemplateInput> = {}): UserTemplateInput {
  return {
    title: "My Template",
    category: CATEGORIES[0].id,
    icon: ICON_NAMES[0],
    base_prompt: "# Role\nYou are a helpful assistant.",
    fields: [],
    checkboxes: [],
    ...overrides,
  } as UserTemplateInput;
}

describe("validateUserTemplate", () => {
  it("accepts a minimal valid template", () => {
    expect(validateUserTemplate(base()).ok).toBe(true);
  });

  it("rejects an unknown icon (mirrors catalog IconName rule)", () => {
    expect(validateUserTemplate(base({ icon: "not-an-icon" as any })).ok).toBe(false);
  });

  it("rejects an unknown category", () => {
    expect(validateUserTemplate(base({ category: "nope" })).ok).toBe(false);
  });

  it("rejects an empty base prompt", () => {
    expect(validateUserTemplate(base({ base_prompt: "" })).ok).toBe(false);
  });

  it("rejects duplicate field ids", () => {
    const r = validateUserTemplate(
      base({
        fields: [
          { id: "a", type: "text", label: "A", prefix: "\n" },
          { id: "a", type: "text", label: "B", prefix: "\n" },
        ] as any,
      })
    );
    expect(r.ok).toBe(false);
  });

  it("requires options for select/pills fields", () => {
    const r = validateUserTemplate(
      base({ fields: [{ id: "tone", type: "pills", label: "Tone", prefix: "\n" }] as any })
    );
    expect(r.ok).toBe(false);
  });

  it("accepts a pills field with options", () => {
    const r = validateUserTemplate(
      base({
        fields: [
          { id: "tone", type: "pills", label: "Tone", prefix: "\n# Tone\n", options: ["Warm", "Formal"] },
        ] as any,
      })
    );
    expect(r.ok).toBe(true);
  });

  it("enforces the 20-field cap", () => {
    const fields = Array.from({ length: 21 }, (_, i) => ({
      id: `f${i}`,
      type: "text",
      label: `F${i}`,
      prefix: "\n",
    }));
    expect(validateUserTemplate(base({ fields: fields as any })).ok).toBe(false);
  });

  it("rejects ids with spaces", () => {
    const r = validateUserTemplate(
      base({ fields: [{ id: "bad id", type: "text", label: "X", prefix: "\n" }] as any })
    );
    expect(r.ok).toBe(false);
  });

  it("strips a crafted is_public flag (sharing seam is parked)", () => {
    const r = validateUserTemplate(base({ is_public: true } as any));
    expect(r.ok).toBe(true);
    if (r.ok) expect("is_public" in r.value).toBe(false);
  });
});

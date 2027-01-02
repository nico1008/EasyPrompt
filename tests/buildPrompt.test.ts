import { describe, it, expect } from "vitest";
import type { Template } from "@/data/types";
import {
  buildPrompt,
  defaultAnswers,
  blankAnswers,
  answeredCount,
  type Answers,
} from "@/lib/buildPrompt";

/* A small, deterministic fixture so assertions don't depend on the live catalog.
   - one field WITH a default, one WITHOUT
   - a select with a default
   - two checkboxes, one default-on */
const fixture: Template = {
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
  base_prompt: "# Role\nYou are a helpful assistant.",
  fields: [
    {
      id: "topic",
      type: "text",
      label: "Topic",
      prefix: "\n\n# Topic\n",
    },
    {
      id: "tone",
      type: "text",
      label: "Tone",
      prefix: "\n\n# Tone\n",
      default: "friendly",
    },
    {
      id: "length",
      type: "select",
      label: "Length",
      options: ["short", "long"],
      prefix: "\n\n# Length\n",
      default: "short",
    },
  ],
  checkboxes: [
    {
      id: "examples",
      label: "Include examples",
      injected_text: "\n\nInclude concrete examples.",
      default: true,
    },
    {
      id: "citations",
      label: "Add citations",
      injected_text: "\n\nCite your sources.",
    },
  ],
};

describe("defaultAnswers", () => {
  it("prefills field defaults and leaves others empty", () => {
    const a = defaultAnswers(fixture);
    expect(a.fields.topic).toBe(""); // no default
    expect(a.fields.tone).toBe("friendly");
    expect(a.fields.length).toBe("short");
  });

  it("turns on default-on checkboxes only", () => {
    const a = defaultAnswers(fixture);
    expect(a.checks.examples).toBe(true);
    expect(a.checks.citations).toBe(false);
  });
});

describe("blankAnswers", () => {
  it("leaves every field empty, ignoring authored defaults", () => {
    const a = blankAnswers(fixture);
    expect(a.fields.topic).toBe("");
    expect(a.fields.tone).toBe(""); // has default "friendly" — ignored
    expect(a.fields.length).toBe(""); // has default "short" — ignored
  });

  it("turns every checkbox off, ignoring default-on", () => {
    const a = blankAnswers(fixture);
    expect(a.checks.examples).toBe(false); // default true — ignored
    expect(a.checks.citations).toBe(false);
  });

  it("includes a key for every field and checkbox", () => {
    const a = blankAnswers(fixture);
    expect(Object.keys(a.fields).sort()).toEqual(["length", "tone", "topic"]);
    expect(Object.keys(a.checks).sort()).toEqual(["citations", "examples"]);
  });

  it("builds only the base prompt (nothing pre-selected to inject)", () => {
    const built = buildPrompt(fixture, blankAnswers(fixture));
    expect(built.text).toBe("# Role\nYou are a helpful assistant.");
    expect(built.answered).toBe(0);
  });
});

describe("answeredCount", () => {
  it("counts non-blank fields and checked boxes", () => {
    const a: Answers = {
      fields: { topic: "AI", tone: "friendly", length: "short" },
      checks: { examples: true, citations: false },
    };
    // 3 filled fields + 1 checked box
    expect(answeredCount(fixture, a)).toBe(4);
  });

  it("does not count whitespace-only fields", () => {
    const a: Answers = {
      fields: { topic: "   ", tone: "", length: "short" },
      checks: { examples: false, citations: false },
    };
    expect(answeredCount(fixture, a)).toBe(1); // only `length`
  });
});

describe("buildPrompt", () => {
  it("smart exclusion: blank fields leave no prefix and no [BRACKET] placeholder", () => {
    const a: Answers = {
      fields: { topic: "", tone: "", length: "" },
      checks: { examples: false, citations: false },
    };
    const built = buildPrompt(fixture, a);
    // Only the base prompt survives.
    expect(built.text).toBe("# Role\nYou are a helpful assistant.");
    expect(built.text).not.toMatch(/\[[A-Z_]+\]/);
    expect(built.text).not.toContain("# Topic");
  });

  it("emits a field's prefix then the value as an `acc` segment", () => {
    const a: Answers = {
      fields: { topic: "AI prompts", tone: "", length: "" },
      checks: { examples: false, citations: false },
    };
    const built = buildPrompt(fixture, a);
    expect(built.text).toContain("# Topic\nAI prompts");
    const acc = built.segments.find((s) => s.kind === "acc");
    expect(acc?.text).toBe("AI prompts");
  });

  it("appends injected_text for checked boxes and skips unchecked ones", () => {
    const a: Answers = {
      fields: { topic: "", tone: "", length: "" },
      checks: { examples: true, citations: false },
    };
    const built = buildPrompt(fixture, a);
    expect(built.text).toContain("Include concrete examples.");
    expect(built.text).not.toContain("Cite your sources.");
  });

  it("marks lines beginning with `#` as muted segments", () => {
    const built = buildPrompt(fixture, defaultAnswers(fixture));
    const role = built.segments.find((s) => s.text === "# Role");
    expect(role?.kind).toBe("mute");
    const body = built.segments.find(
      (s) => s.text === "You are a helpful assistant."
    );
    expect(body?.kind).toBe("normal");
  });

  it("computes total/answered/skipped and token/kb metadata", () => {
    const a: Answers = {
      fields: { topic: "AI", tone: "", length: "" },
      checks: { examples: true, citations: false },
    };
    const built = buildPrompt(fixture, a);
    expect(built.total).toBe(5); // 3 fields + 2 checkboxes
    expect(built.answered).toBe(2); // 1 field + 1 box
    expect(built.skipped).toBe(3);
    expect(built.tokens).toBe(Math.max(1, Math.ceil(built.text.length / 4)));
    expect(built.kb).toMatch(/^\d+\.\d$/); // one decimal place
  });

  it("skipped never goes negative", () => {
    const a = defaultAnswers(fixture);
    // fill everything
    a.fields.topic = "x";
    a.checks.citations = true;
    const built = buildPrompt(fixture, a);
    expect(built.skipped).toBeGreaterThanOrEqual(0);
  });

  it("`.text` equals the concatenation of all segment texts", () => {
    const built = buildPrompt(fixture, defaultAnswers(fixture));
    expect(built.text).toBe(built.segments.map((s) => s.text).join(""));
  });
});

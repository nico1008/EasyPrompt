import { describe, it, expect } from "vitest";
import { highlightMarkdown } from "@/lib/markdown/highlight";

const join = (t: string) => highlightMarkdown(t).map((s) => s.text).join("");

describe("highlightMarkdown — alignment contract", () => {
  it("preserves the input verbatim (character-for-character) so the mirror matches the textarea", () => {
    const samples = [
      "",
      "\n",
      "plain line",
      "# Heading\nbody text\n\n## Sub\n- one\n- two\n",
      "Mixed `code` and **bold** in one line",
      "> a quote\n>\n1. first\n2. second",
      "trailing spaces   \n\tindented\nend",
      "no trailing newline",
      "ends with newline\n",
    ];
    for (const s of samples) expect(join(s)).toBe(s);
  });

  it("preserves a fuzz of random-ish markdown", () => {
    const blob = Array.from({ length: 50 }, (_, i) =>
      i % 3 === 0 ? `# H${i}` : i % 3 === 1 ? `- item **${i}** \`x\`` : `> quote ${i}`
    ).join("\n");
    expect(join(blob)).toBe(blob);
  });
});

describe("highlightMarkdown — kinds", () => {
  it("marks heading lines", () => {
    const segs = highlightMarkdown("# Role");
    expect(segs[0]).toEqual({ text: "# Role", kind: "heading" });
  });

  it("marks list markers and keeps the marker text", () => {
    const segs = highlightMarkdown("- item");
    expect(segs.find((s) => s.kind === "marker")?.text).toBe("- ");
  });

  it("marks blockquotes, inline code, and bold", () => {
    expect(highlightMarkdown("> q")[0].kind).toBe("quote");
    expect(highlightMarkdown("a `b` c").some((s) => s.kind === "code" && s.text === "`b`")).toBe(true);
    expect(highlightMarkdown("a **b** c").some((s) => s.kind === "strong" && s.text === "**b**")).toBe(true);
  });

  it("does not treat a bold line-start as a list", () => {
    const segs = highlightMarkdown("**not a list**");
    expect(segs.some((s) => s.kind === "marker")).toBe(false);
    expect(segs.some((s) => s.kind === "strong")).toBe(true);
  });
});

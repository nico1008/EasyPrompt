import { describe, expect, it } from "vitest";
import type { TemplateDefinition, TemplateDocument } from "@/lib/templates/model";
import { compileTemplate, templateReadiness } from "@/lib/templates/compiler";
import { compareLegacyTemplateParity } from "@/lib/templates/migrationParity";
import { curatedTemplateDefinition, documentFromBlockDoc, notebookTemplateDefinition } from "@/lib/templates/adapters";
import { buildPrompt, blankAnswers } from "@/lib/buildPrompt";
import { buildPromptFromBlocks } from "@/lib/buildPrompt";
import { blockDocFromTemplate } from "@/lib/blocks/fromTemplate";
import { TEMPLATES } from "@/data/templates";

function definition(document: TemplateDocument): TemplateDefinition {
  return {
    identity: { template_key: "curated:test", source_kind: "curated" },
    metadata: { title: "Test", outcome: "", category: "writing", icon: "star", slug: "test" },
    document,
    revision: { template_key: "curated:test", source_kind: "curated", content_revision: 1 },
    publication: { visibility: "public" },
    provenance: { source_surface: "curated_catalog" },
    capabilities: { can_edit: false, can_publish: false, can_remix: true },
  };
}

describe("canonical Template compiler", () => {
  it("preserves legacy curated output across the migration vectors", () => {
    for (const template of TEMPLATES) {
      expect(compareLegacyTemplateParity(template, curatedTemplateDefinition(template))).toEqual([]);
    }
  });

  it("does not count a disabled question as the required interactive path", () => {
    const document: TemplateDocument = {
      schema_version: 1,
      form_groups: [],
      blocks: [
        { id: "static", kind: "content", purpose: "instruction", body: "Static text", enabled: true },
        { id: "disabled", kind: "input", input_type: "short_text", label: "Hidden", required: false, prompt_prefix: "", enabled: false },
      ],
    };
    expect(templateReadiness(definition(document)).map((issue) => issue.code)).toContain("no_interactive_blocks");
  });
  it("preserves curated compiler output through the canonical adapter", () => {
    for (const template of TEMPLATES) {
      const legacy = buildPrompt(template, blankAnswers(template));
      const canonical = compileTemplate(curatedTemplateDefinition(template), {});
      expect(canonical.text, template.slug).toBe(legacy.text);
    }
  });

  it("preserves paragraph joining for legacy block Templates", () => {
    const doc = blockDocFromTemplate(TEMPLATES[0]);
    const definition = notebookTemplateDefinition({
      id: "legacy",
      name: doc.title,
      doc,
      visibility: "private",
      shareSlug: null,
    });
    const all: Record<string, string | boolean> = {};
    for (const block of doc.blocks) {
      if (block.kind === "variable") all[block.id] = "Example";
      if (block.kind === "optional_toggle") all[block.id] = true;
    }
    const legacyDoc = {
      ...doc,
      blocks: doc.blocks.map((block) => {
        if (block.kind === "variable") return { ...block, value: "Example" };
        if (block.kind === "optional_toggle") return { ...block, suggestedSelected: true };
        return block;
      }),
    };
    expect(compileTemplate(definition, all).text).toBe(buildPromptFromBlocks(legacyDoc).text);
    expect(documentFromBlockDoc(doc).schema_version).toBe(1);
  });

  it("allows optional-only Templates but disables actions while blank", () => {
    const result = compileTemplate(
      definition({
        schema_version: 1,
        form_groups: [],
        blocks: [
          {
            id: "topic",
            kind: "input",
            input_type: "short_text",
            label: "Topic",
            required: false,
            prompt_prefix: "Topic: ",
            enabled: true,
          },
        ],
      }),
      { topic: "" }
    );

    expect(result.blocking_issues).toEqual([]);
    expect(result.actions.can_copy).toBe(false);
    expect(compileTemplate(definition(resultDefinition().document), { topic: "Space" }).actions.can_copy).toBe(true);
  });

  it("reports malformed choices against their source block", () => {
    const template = definition({
      schema_version: 1,
      form_groups: [],
      blocks: [
        {
          id: "tone",
          kind: "input",
          input_type: "single_choice",
          presentation: "pills",
          label: "Tone",
          options: ["Warm", "Warm"],
          required: false,
          prompt_prefix: "Tone: ",
          enabled: true,
        },
      ],
    });
    expect(templateReadiness(template)).toContainEqual(
      expect.objectContaining({ code: "duplicate_choice_option", source_block_id: "tone" })
    );
  });

  it("separates required completion from structural readiness", () => {
    const template = definition({
      schema_version: 1,
      form_groups: [],
      blocks: [
        {
          id: "brief",
          kind: "input",
          input_type: "long_text",
          label: "Brief",
          required: true,
          prompt_prefix: "Brief: ",
          enabled: true,
        },
      ],
    });
    const blank = compileTemplate(template, { brief: "" });
    expect(blank.completion.missing_required_block_ids).toEqual(["brief"]);
    expect(blank.blocking_issues).toContainEqual(
      expect.objectContaining({ code: "missing_required_answer", source_block_id: "brief" })
    );
    expect(templateReadiness(template)).toEqual([]);
  });

  it("rejects static finished text as a Template", () => {
    const template = definition({
      schema_version: 1,
      form_groups: [],
      blocks: [
        { id: "copy", kind: "content", purpose: "instruction", body: "Finished Prompt", enabled: true },
      ],
    });
    expect(templateReadiness(template)).toContainEqual(
      expect.objectContaining({ code: "no_interactive_blocks" })
    );
  });
});

function resultDefinition(): TemplateDefinition {
  return definition({
    schema_version: 1,
    form_groups: [],
    blocks: [
      {
        id: "topic",
        kind: "input",
        input_type: "short_text",
        label: "Topic",
        required: false,
        prompt_prefix: "Topic: ",
        enabled: true,
      },
    ],
  });
}

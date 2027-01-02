import { describe, expect, it } from "vitest";
import { WORKFLOWS } from "@/data/workflows";
import { catalogWorkflowToDraft, readWorkflowDocument, validateWorkflowDraft, validateWorkflowForPublish, workflowDraftSaveError } from "@/lib/userWorkflows/schema";

describe("user Workflow documents", () => {
  it("gives every curated Workflow a stable unique catalog identity", () => {
    expect(new Set(WORKFLOWS.map((workflow) => workflow.catalogId)).size).toBe(WORKFLOWS.length);
    expect(WORKFLOWS.every((workflow) => workflow.catalogId.trim())).toBe(true);
  });

  it("creates an independent valid remix document with UUID step ids", () => {
    const draft = catalogWorkflowToDraft(WORKFLOWS[0]);
    expect(validateWorkflowDraft(draft).success).toBe(true);
    expect(validateWorkflowForPublish(draft)).toEqual([]);
    expect(draft.document.steps.every((step) => /^[0-9a-f-]{36}$/i.test(step.id))).toBe(true);
  });

  it("permits incomplete drafts but rejects them for publishing", () => {
    const draft = { title: "", category: WORKFLOWS[0].category, blurb: "", overview: "", timeLabel: "", document: { version: 1 as const, prerequisites: [], steps: [] } };
    expect(validateWorkflowDraft(draft).success).toBe(true);
    expect(workflowDraftSaveError(draft)).toBeTruthy();
    expect(validateWorkflowForPublish(draft).length).toBeGreaterThan(0);
  });

  it("allows a meaningful partial draft to be saved without being publishable", () => {
    const draft = { title: "Research plan", category: WORKFLOWS[0].category, blurb: "", overview: "", timeLabel: "", document: { version: 1 as const, prerequisites: [], steps: [] } };
    expect(workflowDraftSaveError(draft)).toBeNull();
    expect(validateWorkflowForPublish(draft).length).toBeGreaterThan(0);
  });

  it("fails closed for unknown document versions", () => {
    expect(() => readWorkflowDocument({ version: 2, prerequisites: [], steps: [] }, 2)).toThrow(/Unsupported/);
  });
});

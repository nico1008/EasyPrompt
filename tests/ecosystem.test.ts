import { describe, expect, it } from "vitest";
import { EXAMPLE_PROMPTS } from "@/data/prompts";
import { getTemplate, relatedTemplates } from "@/data/templates";
import {
  ecosystemLinksForPrompt,
  ecosystemLinksForTemplate,
  workflowsUsingPrompt,
  workflowsUsingTemplate,
} from "@/data/ecosystem";
import { resolveWorkflowContext, withWorkflowContext } from "@/lib/workflows/context";

describe("Workflow navigation context", () => {
  it("adds Workflow and step context without dropping an existing query", () => {
    expect(withWorkflowContext("/templates/example?restoreDraft=1", "job-pack", "draft")).toBe(
      "/templates/example?restoreDraft=1&workflow=job-pack&step=draft"
    );
  });

  it("resolves only real Workflow steps", () => {
    const context = resolveWorkflowContext("job-application-pack", "cover-letter");
    expect(context?.workflowTitle).toBe("Job application pack");
    expect(context?.returnHref).toBe("/workflows/job-application-pack#step-cover-letter");
    expect(resolveWorkflowContext("job-application-pack", "missing")).toBeNull();
  });
});

describe("derived ecosystem links", () => {
  it("finds real Workflow references in both directions", () => {
    expect(workflowsUsingTemplate("tailored-cover-letter").length).toBeGreaterThan(0);
    expect(workflowsUsingPrompt("swe-cover-letter").length).toBeGreaterThan(0);
  });

  it("links a Template to its ready example Prompt", () => {
    const prompt = EXAMPLE_PROMPTS.find((item) => item.sourceTemplateSlug);
    expect(prompt).toBeDefined();
    const links = ecosystemLinksForTemplate(prompt!.sourceTemplateSlug!);
    expect(links).toContainEqual(
      expect.objectContaining({ kind: "prompt", href: `/prompts/${prompt!.slug}` })
    );
  });

  it("never pads related Templates with another category", () => {
    const current = getTemplate("tailored-cover-letter");
    expect(current).toBeDefined();
    expect(relatedTemplates(current!.slug).every((item) => item.category === current!.category)).toBe(true);
  });

  it("shows no arbitrary links for a Prompt unused by a Workflow", () => {
    const unused = EXAMPLE_PROMPTS.find((prompt) => workflowsUsingPrompt(prompt.slug).length === 0);
    expect(unused).toBeDefined();
    expect(ecosystemLinksForPrompt(unused!.slug)).toEqual([]);
  });
});

import { notebookDraftKey } from "./notebookDraft";

export const defaultOutcome = "Fill the reusable inputs to generate a Prompt.";
export function hasTemplateDraft(doc: { blocks: unknown[]; title: string; outcome?: string; category?: string }) {
  return Boolean(doc.blocks.length || doc.title.trim() ||
    (doc.outcome !== undefined && doc.outcome !== defaultOutcome) ||
    (doc.category && doc.category !== "work"));
}

export const buildKinds = ["template", "prompt", "workflow"] as const;
export type BuildKind = typeof buildKinds[number];

export function buildDraftKey(kind: BuildKind, id = "new") {
  if (kind === "template") return notebookDraftKey(id);
  if (kind === "prompt") return `easyprompt.promptdraft.${id}`;
  return `easyprompt.workflow-editor.${id}`;
}

export const starters = {
  template: { slug: "react-component-scaffold", title: "React component scaffold", icon: "code" },
  prompt: { slug: "bug-repro-report", title: "Bug reproduction report", icon: "wrench" },
  workflow: { slug: "website-ux-improvement", title: "Website UX review", icon: "review" },
} as const;

export function starterHref(kind: BuildKind) {
  return `/build/${kind}?from=${starters[kind].slug}`;
}

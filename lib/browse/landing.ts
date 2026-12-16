import { EXAMPLE_PROMPTS } from "@/data/prompts";
import { categoryLabel, displayTitle, TEMPLATES } from "@/data/templates";
import { WORKFLOWS } from "@/data/workflows";
import type { IconName } from "@/components/iconNames";
import type { CatalogEntry } from "./search";

const workflowIcons: Record<string, IconName> = {
  writing: "briefcase", marketing: "megaphone", work: "review", education: "book", life: "meal",
};

// Send search metadata to the landing page without shipping Prompt bodies or Workflow steps.
export const landingCatalog: CatalogEntry[] = [
  ...TEMPLATES.map((t) => ({
    type: "Template" as const,
    title: displayTitle(t),
    href: `/templates/${t.slug}`,
    icon: t.icon,
    keywords: `${categoryLabel(t.category)} ${t.blurb} ${t.tag}`,
  })),
  ...EXAMPLE_PROMPTS.map((p) => ({
    type: "Prompt" as const,
    title: p.title,
    href: `/prompts/${p.slug}`,
    icon: p.icon,
    keywords: `${categoryLabel(p.category)} ${p.blurb} ${p.tag}`,
  })),
  ...WORKFLOWS.map((w) => ({
    type: "Workflow" as const,
    title: w.title,
    href: `/workflows/${w.slug}`,
    icon: workflowIcons[w.category] ?? "book",
    keywords: `${categoryLabel(w.category)} ${w.blurb} ${w.steps.map(step => step.title).join(" ")}`,
  })),
];

const featuredPaths = [
  "/templates/weekly-meal-planner",
  "/prompts/swe-cover-letter",
  "/workflows/job-application-pack",
  "/workflows/website-ux-improvement",
  "/prompts/react-table-scaffold",
  "/templates/daily-work-update",
];

export const featuredEntries = featuredPaths.map((href) => {
  const entry = landingCatalog.find((item) => item.href === href);
  if (!entry) throw new Error(`Missing featured catalog entry: ${href}`);
  return entry;
});

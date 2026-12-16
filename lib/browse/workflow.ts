import { workflowStepCount, workflowToolMix, type Workflow } from "@/data/workflows";
import type { Database } from "@/lib/supabase/types";
import type { BrowseWorkflowItem } from "./types";

export type PublicWorkflow = Database["public"]["Functions"]["published_workflows"]["Returns"][number];

const taskIcons: Record<string, BrowseWorkflowItem["icon"]> = {
  "job-application-pack": "briefcase",
  "content-campaign-plan": "megaphone",
  "website-ux-improvement": "wrench",
  "landing-page-build-pass": "code",
  "prd-from-idea": "review",
  "research-synthesis-brief": "book",
  "healthier-week-plan": "workout",
};

export function workflowToItem(w: Workflow): BrowseWorkflowItem {
  return {
    key: "house-" + w.id, origin: "house", href: "/workflows/" + w.slug,
    title: w.title, category: w.category, blurb: w.blurb, icon: taskIcons[w.slug] ?? "book",
    stepTitles: w.steps.map(step => step.title).join(" "),
    time: w.timeLabel, overview: w.overview, steps: workflowStepCount(w), mix: workflowToolMix(w).label,
    creator: { kind: "house" }, bookmark: { kind: "catalog_workflow", key: w.catalogId },
    popular: Boolean(w.popular), recency: w.added ?? 0,
  };
}

export function communityWorkflowToItem(w: PublicWorkflow): BrowseWorkflowItem {
  return {
    key: "community-" + w.id, origin: "community", href: "/w/" + w.share_slug,
    title: w.title, category: w.category, blurb: w.blurb, icon: "book",
    time: w.time_label, overview: "", steps: null, mix: null,
    creator: { kind: "community", author: w.author_username ? { username: w.author_username } : null },
    bookmark: { kind: "user_workflow", key: w.share_slug },
    popular: false, recency: Date.parse(w.created_at),
  };
}

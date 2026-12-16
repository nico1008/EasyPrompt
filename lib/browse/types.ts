/* Unified browse-item model: one shape per object type that both first-party
 * ("house") and public community items normalize into, so the browse
 * pages render a single mixed grid with one sort/filter pipeline. Pure types. */

import type { IconName } from "@/components/iconNames";
import type { CommunityAuthor } from "@/lib/community/map";
import type { BookmarkTarget } from "@/lib/bookmarks/schema";

export type Origin = "house" | "community";

/** Who made an item. House = first-party ("EasyPrompt"); community = an author
 *  (null when the author has no username). */
export type Creator = { kind: "house" } | { kind: "community"; author: CommunityAuthor | null };

export type PromptMetricKind = "example_prompt" | "user_prompt";
export type TemplateMetricKind = "catalog" | "user_template";

export type BrowsePromptItem = {
  key: string;
  origin: Origin;
  /** Metric key + identity (catalog slug or share slug). */
  slug: string;
  href: string;
  /** Markdown filename retained for search. */
  fileName: string;
  icon: IconName;
  /** Human title (search + aria-label). */
  title: string;
  blurb: string;
  tag: string;
  category: string | null;
  metricKind: PromptMetricKind;
  /** Full body when known up-front (house). Community resolves it lazily on Copy. */
  body: string | null;
  bookmark: BookmarkTarget | null;
  creator: Creator;
  /** Sort recency in each origin's own scale (house = authored ordinal; community
   *  = created_at epoch ms). Compared only within an origin bucket. */
  recency: number;
  popular: boolean;
};

export type BrowseTemplateItem = {
  key: string;
  origin: Origin;
  slug: string;
  href: string;
  title: string;
  blurb: string;
  icon: IconName;
  tag: string;
  category: string | null;
  metricKind: TemplateMetricKind;
  popular: boolean;
  /** House only — community templates carry neither. */
  questionCount: number | null;
  requiredCount: number | null;
  showRating: boolean;
  bookmark: BookmarkTarget | null;
  creator: Creator;
  recency: number;
};

export type BrowseWorkflowItem = {
  key: string;
  origin: Origin;
  href: string;
  title: string;
  blurb: string;
  category: string;
  icon: IconName;
  time: string;
  overview: string;
  stepTitles?: string;
  steps: number | null;
  mix: string | null;
  creator: Creator;
  bookmark: BookmarkTarget;
  recency: number;
  popular: boolean;
};

export type BrowseItem = BrowseTemplateItem | BrowsePromptItem | BrowseWorkflowItem;

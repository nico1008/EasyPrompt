import { categoryLabel } from "@/data/templates";
import { affinityScore } from "@/lib/personalization/affinity";
import { byOriginThenRecency } from "./map";
import { normalize, taskKeywords } from "./search";
import type { BrowseItem } from "./types";

export type CatalogKind = "Templates" | "Prompts" | "Workflows";
export type Sort = "popular" | "new" | "az" | "foryou";
export type Source = "all" | "official" | "community";
export type Filter = "none" | "top" | "small" | "fresh";

export type Selection = {
  q: string;
  category: string;
  source: Source;
  filter: Filter;
  sort: Sort;
};

export const defaults: Selection = {
  q: "", category: "all", source: "all", filter: "none", sort: "popular",
};

export function readSelection(params: URLSearchParams, kind: CatalogKind, categories: string[]): Selection {
  const cat = params.get("category");
  const source = params.get("source");
  const sort = params.get("sort");
  const filter = params.get("filter");
  return {
    q: params.get("q") ?? "",
    category: cat && categories.includes(cat) ? cat : "all",
    source: source === "community" || source === "official" ? source : "all",
    sort: sort === "az" || sort === "new" || (kind === "Templates" && sort === "foryou") ? sort : "popular",
    filter: kind === "Templates" && source !== "community" && (filter === "top" || filter === "small" || filter === "fresh") ? filter : "none",
  };
}

export function matchesFilter(item: BrowseItem, filter: Filter) {
  if (filter === "none") return true;
  if (item.origin !== "house" || !("questionCount" in item)) return false;
  if (filter === "top") return item.popular;
  if (filter === "small") return item.questionCount !== null && item.questionCount <= 4;
  return item.recency >= 4;
}

export function discover<T extends BrowseItem>(
  items: T[],
  { q, source, category, sort, filter }: Selection,
  affinity = new Map<string, number>()
) {
  const keywords = taskKeywords(q);
  const words = keywords.split(" ");
  const counts = new Map<string, number>();
  const results = items.filter((item) => {
    if (source !== "all" && (source === "official") !== (item.origin === "house")) return false;
    if (!matchesFilter(item, filter)) return false;
    if (q.trim()) {
      const details = "time" in item ? [item.time, item.overview, item.mix] : [item.tag];
      if ("fileName" in item) details.push(item.fileName);
      if (item.creator.kind === "community") details.push(item.creator.author?.username ?? "");
      const text = normalize([item.title, item.blurb, categoryLabel(item.category ?? ""), ...details].join(" "));
      if (!keywords || !words.every((word) => text.includes(word))) return false;
    }
    counts.set("all", (counts.get("all") ?? 0) + 1);
    if (item.category) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    return category === "all" || category === item.category;
  });

  results.sort((a, b) => {
    if (sort === "az") return a.title.localeCompare(b.title);
    if (sort === "foryou") {
      const score = affinityScore(affinity, b.category ?? "") - affinityScore(affinity, a.category ?? "");
      if (score !== 0) return score;
    }
    if (sort === "popular" && a.popular !== b.popular) return a.popular ? -1 : 1;
    return byOriginThenRecency(a, b);
  });
  return { counts, results };
}

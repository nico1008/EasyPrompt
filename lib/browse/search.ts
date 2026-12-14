import type { IconName } from "@/components/iconNames";

export type CatalogEntry = {
  type: "Template" | "Prompt" | "Workflow";
  title: string;
  href: string;
  icon: IconName;
  keywords: string;
};

export function normalize(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function taskKeywords(query: string) {
  return normalize(query).replace(/^(?:(?:write|create|make|build|find|draft) )?(?:an? |the )?/, "");
}

/** Match task keywords even when entered as a request, e.g. "write a cover letter". */
export function searchCatalog(entries: CatalogEntry[], query: string): CatalogEntry[] {
  const phrase = taskKeywords(query);
  if (!phrase) return [];
  const words = phrase.split(" ");
  return entries.flatMap((entry) => {
    const title = normalize(entry.title);
    const details = normalize(`${entry.type}s ${entry.keywords}`);
    let score = title.startsWith(phrase) ? 10 : 0;
    for (const word of words) {
      if (title.includes(word)) score += 3;
      else if (!details.includes(word)) return [];
    }
    return [{ entry, score }];
  }).sort((a, b) => b.score - a.score).map(({ entry }) => entry);
}

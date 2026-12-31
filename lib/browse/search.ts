import type { IconName } from "@/components/iconNames";

export type CatalogEntry = {
  type: "Template" | "Prompt" | "Workflow" | "Skill";
  title: string;
  href: string;
  icon: IconName;
  keywords: string;
};

export function normalize(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function taskKeywords(query: string) {
  return normalize(query)
    .replace(/^(?:(?:please|help me|can you|could you) )*(?:(?:write|create|make|build|find|draft) )?(?:an? |the )?/, "")
    .replace(/\bmy /g, "");
}

// Permit a single missing letter in a longer title word. Short terms such as
// UX and PRD stay literal, and every other word in the request must still match.
function missingLetter(word: string, title: string) {
  if (word.length < 5) return false;
  return title.split(" ").some(candidate => {
    if (candidate.length !== word.length + 1) return false;
    for (let i = 0; i < candidate.length; i++) {
      if (candidate.slice(0, i) + candidate.slice(i + 1) === word) return true;
    }
    return false;
  });
}

export function matchScore(phrase: string, titleText: string, detailsText: string): number | null {
  if (!phrase) return null;
  const title = normalize(titleText);
  const details = normalize(detailsText);
  let score = title === phrase ? 30 : title.startsWith(phrase) ? 10 : 0;
  let corrected = false;
  for (const word of phrase.split(" ")) {
    if (title.includes(word)) score += 3;
    else if (!details.includes(word)) {
      if (corrected || !missingLetter(word, title)) return null;
      corrected = true;
      score -= 5;
    }
  }
  return score;
}

/** Match task keywords even when entered as a request, e.g. "write a cover letter". */
export function searchCatalog(entries: CatalogEntry[], query: string): CatalogEntry[] {
  const phrase = taskKeywords(query);
  if (!phrase) return [];
  return entries.flatMap((entry) => {
    const score = matchScore(phrase, entry.title, entry.type + "s " + entry.keywords);
    return score === null ? [] : [{ entry, score }];
  }).sort((a, b) => b.score - a.score).map(({ entry }) => entry);
}

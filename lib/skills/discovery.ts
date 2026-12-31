import type { IconName } from "@/components/iconNames";
import type { CatalogEntry } from "@/lib/browse/search";
import { skillSource } from "./source";

// Classification is based on the Skill folder, never the repository name.
export const skillGroups = ["Documents", "Design", "Video", "Development", "Communication", "Learning", "Other"] as const;
export type SkillGroup = typeof skillGroups[number];

export function skillGroup(path: string): SkillGroup {
  const key = path.split("/").at(-1)!;
  if (/^(hyperframes|media-use)/.test(key)) return "Video";
  if (/^grill-/.test(key)) return "Communication";
  if (/^(pdf|pptx|docx|xlsx|doc-|document)/.test(key)) return "Documents";
  if (/design|brand|theme|art$|canvas|gif/.test(key)) return "Design";
  if (/comms|email|writing|slack/.test(key)) return "Communication";
  if (/academy|discernment|learn|tutorial/.test(key)) return "Learning";
  if (/web|api|mcp|code|creator|test|sdk|browser|find-skills|^tdd$/.test(key)) return "Development";
  return "Other";
}

const icons: Record<SkillGroup, IconName> = {
  Documents: "note", Design: "heading", Video: "zap", Development: "code",
  Communication: "megaphone", Learning: "lesson", Other: "wrench",
};

const searchAliases: Record<string, string> = {
  "vercel-labs": "Vercel Labs",
  "heygen-com": "HeyGen",
  mattpocock: "Matt Pocock",
  anthropics: "Anthropic Claude",
};

export function skillEntry(key: string): CatalogEntry {
  const source = skillSource(key);
  if (!source) throw new Error("Invalid catalog Skill reference");
  const category = skillGroup(key);
  const publisher = searchAliases[source.repository.split("/")[0]] ?? "";
  return {
    title: source.title, type: "Skill", href: source.href, icon: icons[category],
    keywords: publisher + " GitHub agent " + category + " " + source.repository + " " + key.split("/").at(-1),
  };
}

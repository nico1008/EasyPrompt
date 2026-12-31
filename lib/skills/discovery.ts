import type { IconName } from "@/components/iconNames";
import type { CatalogEntry } from "@/lib/browse/search";
import { skillTitle } from "./source";

// Only presentation hints live here. The upstream manifest determines what exists.
export const skillGroups = ["Documents", "Design", "Development", "Communication", "Learning", "Other"] as const;
export type SkillGroup = typeof skillGroups[number];

export function skillGroup(key: string): SkillGroup {
  if (/^(pdf|pptx|docx|xlsx|doc-|document)/.test(key)) return "Documents";
  if (/design|brand|theme|art$|canvas|gif/.test(key)) return "Design";
  if (/comms|email|writing|slack/.test(key)) return "Communication";
  if (/academy|discernment|learn|tutorial/.test(key)) return "Learning";
  if (/web|api|mcp|code|creator|test|sdk/.test(key)) return "Development";
  return "Other";
}

const icons: Record<SkillGroup, IconName> = {
  Documents: "note", Design: "heading", Development: "code",
  Communication: "megaphone", Learning: "lesson", Other: "wrench",
};

export function skillEntry(key: string): CatalogEntry {
  const category = skillGroup(key);
  return {
    title: skillTitle(key), type: "Skill", href: "/skills/" + key, icon: icons[category],
    keywords: "Anthropic Claude GitHub agent " + category + " " + key,
  };
}

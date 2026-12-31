import type { Skill } from "./source";

// Catalog membership is independent of install totals. Anthropic comes from its manifest.
export const additionalKeys = [
  "heygen-com/hyperframes/main/skills/hyperframes",
  "heygen-com/hyperframes/main/skills/hyperframes-cli",
  "heygen-com/hyperframes/main/skills/hyperframes-registry",
  "heygen-com/hyperframes/main/skills/media-use",
  "mattpocock/skills/main/skills/engineering/grill-with-docs",
  "mattpocock/skills/main/skills/engineering/improve-codebase-architecture",
  "mattpocock/skills/main/skills/engineering/tdd",
  "mattpocock/skills/main/skills/productivity/grill-me",
  "vercel-labs/agent-browser/main/skills/agent-browser",
  "vercel-labs/skills/main/skills/find-skills",
];

export function byTitle(a: Skill, b: Skill) {
  return a.title.localeCompare(b.title, "en") || a.key.localeCompare(b.key, "en");
}

// The server supplies the popularity order. Filtering preserves it.
export function sortSkills(skills: Skill[], order: string) {
  return order === "popular" ? skills : [...skills].sort(byTitle);
}

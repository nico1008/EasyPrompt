import type { Skill } from "./source";

// All-time installs, descending, checked 2026-12-31. This order does not
// determine membership in the live Anthropic manifest.
const popularity = new Map([
  "vercel-labs/skills/main/skills/find-skills",
  "vercel-labs/agent-browser/main/skills/agent-browser",
  "heygen-com/hyperframes/main/skills/hyperframes-cli",
  "heygen-com/hyperframes/main/skills/hyperframes",
  "heygen-com/hyperframes/main/skills/media-use",
  "heygen-com/hyperframes/main/skills/hyperframes-registry",
  "mattpocock/skills/main/skills/productivity/grill-me",
  "mattpocock/skills/main/skills/engineering/grill-with-docs",
  "mattpocock/skills/main/skills/engineering/improve-codebase-architecture",
  "mattpocock/skills/main/skills/engineering/tdd",
  "frontend-design",
  "skill-creator",
  "pptx",
  "pdf",
  "docx",
  "webapp-testing",
  "xlsx",
  "mcp-builder",
  "canvas-design",
  "web-artifacts-builder",
  "brand-guidelines",
  "theme-factory",
  "doc-coauthoring",
  "algorithmic-art",
  "internal-comms",
  "claude-api",
  "slack-gif-creator",
  "discernment-nudge",
  "academy-guide",
].map((key, index) => [key, index]));

export const additionalKeys = [...popularity.keys()].filter(key => key.includes("/"));

export function sortSkills(skills: Skill[], order: string) {
  return [...skills].sort((a, b) => {
    if (order === "popular") {
      const left = popularity.get(a.key) ?? popularity.size;
      const right = popularity.get(b.key) ?? popularity.size;
      if (left !== right) return left - right;
    }
    return a.title.localeCompare(b.title, "en") || a.key.localeCompare(b.key, "en");
  });
}

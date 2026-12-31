// Reviewed in skills.sh All Time order on 2026-12-31, excluding Anthropic.
// Only references belong here. Read the current SKILL.md metadata from GitHub.
export const popularSkills = [
  { key: "vercel-labs/skills/main/skills/find-skills", publisher: "Vercel Labs" },
  { key: "vercel-labs/agent-browser/main/skills/agent-browser", publisher: "Vercel Labs" },
  { key: "heygen-com/hyperframes/main/skills/hyperframes-cli", publisher: "HeyGen" },
  { key: "heygen-com/hyperframes/main/skills/hyperframes", publisher: "HeyGen" },
  { key: "heygen-com/hyperframes/main/skills/media-use", publisher: "HeyGen" },
  { key: "mattpocock/skills/main/skills/productivity/grill-me", publisher: "Matt Pocock" },
  { key: "heygen-com/hyperframes/main/skills/hyperframes-registry", publisher: "HeyGen" },
  { key: "mattpocock/skills/main/skills/engineering/grill-with-docs", publisher: "Matt Pocock" },
  { key: "mattpocock/skills/main/skills/engineering/improve-codebase-architecture", publisher: "Matt Pocock" },
  { key: "mattpocock/skills/main/skills/engineering/tdd", publisher: "Matt Pocock" },
].map((source, index) => ({ ...source, rank: index + 1 }));

export function popularSkill(key: string) {
  return popularSkills.find(skill => skill.key === key);
}

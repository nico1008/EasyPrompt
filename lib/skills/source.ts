export const ANTHROPIC = "anthropics/skills";
const prefix = ANTHROPIC + "/main/skills/";
const segment = /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/;

export function skillSource(key: string) {
  if (!key || key.length > 120 || !key.split("/").every(part => segment.test(part))) return null;
  const path = key.includes("/") ? key : prefix + key;
  const [owner, repo, branch, ...folders] = path.split("/");
  if (!branch || !/^[A-Za-z0-9-]+$/.test(owner)) return null;
  const repository = owner + "/" + repo;
  const canonical = path.startsWith(prefix) && folders.length === 2 ? folders[1] : path;
  return {
    key: canonical,
    title: skillTitle(folders.at(-1) ?? repo),
    repository,
    href: "/skills/" + canonical,
    github: "https://github.com/" + repository + "/tree/" + [branch, ...folders].join("/"),
    raw: "https://raw.githubusercontent.com/" + path + "/SKILL.md",
  };
}

export function skillTitle(slug: string) {
  return slug.split(/[-_]+/).map(word => /^(pdf|docx|pptx|xlsx|api|mcp|gif|ui|ux)$/i.test(word)
    ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export function skillFromLink(value: string) {
  const match = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)\/(tree|blob)\/([^?#]+?)(?:\/)?(?:[?#].*)?$/.exec(value.trim());
  if (!match) return null;
  const [, owner, repo, type, path] = match;
  if (type === "blob" && !path.endsWith("/SKILL.md")) return null;
  const folder = type === "blob" ? path.slice(0, -"/SKILL.md".length) : path;
  return skillSource(owner.toLowerCase() + "/" + repo.toLowerCase() + "/" + folder);
}

export type Skill = { key: string; title: string; description: string };

export const ANTHROPIC = "anthropics/skills";
const prefix = ANTHROPIC + "/main/skills/";
const segment = /^\.?[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/;

export function skillSource(key: string) {
  if (!key || key.length > 120 || key.startsWith(".") || !key.split("/").every(part => segment.test(part))) return null;
  const path = key.includes("/") ? key : prefix + key;
  const [owner, repo, branch, ...folders] = path.split("/");
  if (!branch || !/^[A-Za-z0-9-]+$/.test(owner)) return null;
  const repository = owner + "/" + repo;
  const canonical = path.startsWith(prefix) && folders.length === 2 && !folders[1].startsWith(".") ? folders[1] : path;
  const location = [branch, ...folders].join("/");
  return {
    key: canonical,
    title: skillTitle(folders.at(-1) ?? repo),
    repository,
    folder: folders.join("/"),
    branch,
    href: "/skills/" + canonical,
    github: "https://github.com/" + repository + "/tree/" + location,
    file: "https://github.com/" + repository + "/blob/" + location + "/SKILL.md",
    raw: "https://raw.githubusercontent.com/" + path + "/SKILL.md",
  };
}

export function skillTitle(slug: string) {
  return slug.split(/[-_]+/).map(word => /^(pdf|docx|pptx|xlsx|api|mcp|gif|ui|ux|tdd|cli)$/i.test(word)
    ? word.toUpperCase() : word === "hyperframes" ? "HyperFrames" : word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export function skillFromLink(value: string) {
  const url = value.trim().split(/[?#]/, 1)[0].replace(/\/$/, "");
  const match = /^https:\/\/(github\.com|raw\.githubusercontent\.com)\/([A-Za-z0-9-]+)\/([\w.-]+)\/(.+)$/.exec(url);
  if (!match) return null;
  const [, host, owner, repo, path] = match;
  const raw = host === "raw.githubusercontent.com";
  if (!raw && !/^(tree|blob)\//.test(path)) return null;
  const file = raw || path.startsWith("blob/");
  const location = raw ? path.replace(/^refs\/heads\//, "") : path.slice(5);
  if (file && !location.endsWith("/SKILL.md")) return null;
  const folder = file ? location.slice(0, -"/SKILL.md".length) : location;
  return skillSource(owner.toLowerCase() + "/" + repo.toLowerCase() + "/" + folder);
}

export type Skill = { key: string; title: string; description: string };

import { parse } from "yaml";
import { z } from "zod";
import { skillSource, skillTitle, type Skill } from "./source";

const manifest = z.object({
  plugins: z.array(z.object({ skills: z.array(z.string()).optional() })),
});

export function catalogKeys(data: unknown) {
  const keys = manifest.parse(data).plugins.flatMap(plugin => plugin.skills ?? [])
    .map(path => /^\.\/skills\/([a-z0-9][a-z0-9-]{0,63})$/.exec(path)?.[1])
    .filter((key): key is string => Boolean(key));
  return Array.from(new Set(keys)).sort();
}

export function parseSkill(key: string, markdown: string): Skill | null {
  const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(markdown)?.[1];
  if (!header || header.length > 8192) return null;
  let metadata;
  try {
    metadata = parse(header, { schema: "failsafe", maxAliasCount: 0 });
  } catch {
    return null;
  }
  const result = z.object({
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(4096),
  }).safeParse(metadata);
  if (!result.success) return null;
  return { key, title: skillTitle(result.data.name), description: result.data.description };
}

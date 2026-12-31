import "server-only";
import { z } from "zod";
import { additionalKeys, byTitle } from "./popular";
import { ANTHROPIC, skillSource, type Skill } from "./source";

// Registry IDs use the full repository plus the Skill slug, not the GitHub folder path.
const sources = new Set([ANTHROPIC]);
const catalogKeys = new Map<string, string>();
for (const key of additionalKeys) {
  const source = skillSource(key);
  if (!source) throw new Error("Invalid Skill source");
  sources.add(source.repository);
  catalogKeys.set(source.repository + "/" + source.folder.split("/").at(-1), key);
}

const pageSchema = z.object({
  data: z.array(z.object({
    source: z.string(),
    slug: z.string().min(1).max(160),
    installs: z.number().int().nonnegative(),
  })).min(1).max(100),
  pagination: z.object({ page: z.number().int(), hasMore: z.boolean() }),
});

export type InstallSnapshot = {
  updatedAt: string;
  counts: Record<string, number>;
};

export class RegistryError extends Error {
  constructor(message: string, readonly retryAfter = 60) {
    super(message);
  }
}

async function readSource(source: string, token: string, signal: AbortSignal) {
  const counts = new Map<string, number>();
  for (let page = 0; page < 5; page++) {
    const params = new URLSearchParams({ source, view: "all-time", page: String(page), per_page: "100" });
    const response = await fetch("https://skills.sh/api/v1/skills?" + params, {
      headers: { Authorization: "Bearer " + token },
      redirect: "error", cache: "no-store", signal,
    });
    if (!response.ok) {
      const wait = Number(response.headers.get("Retry-After")) || 60;
      throw new RegistryError("Registry HTTP " + response.status, Math.max(60, wait));
    }
    const result = pageSchema.safeParse(await response.json());
    if (!result.success || result.data.pagination.page !== page) throw new RegistryError("Invalid registry page");
    for (const row of result.data.data) {
      if (row.source !== source) throw new RegistryError("Unexpected registry source");
      const key = source === ANTHROPIC ? row.slug : catalogKeys.get(source + "/" + row.slug);
      if (!key) continue;
      if (counts.has(key)) throw new RegistryError("Duplicate registry entry");
      counts.set(key, row.installs);
    }
    if (!result.data.pagination.hasMore) {
      if (!counts.size) throw new RegistryError("Empty registry source");
      return counts;
    }
  }
  throw new RegistryError("Registry page limit exceeded");
}

export async function fetchInstalls(token: string): Promise<InstallSnapshot> {
  const signal = AbortSignal.timeout(3000);
  const repositories = await Promise.all([...sources].map(source => readSource(source, token, signal)));
  const counts = Object.fromEntries(repositories.flatMap(repo => [...repo]));
  return { updatedAt: new Date().toISOString(), counts };
}

export function orderByInstalls(skills: Skill[], snapshot: InstallSnapshot | null) {
  function count(key: string) {
    return snapshot && Object.hasOwn(snapshot.counts, key) ? snapshot.counts[key] : -1;
  }
  return [...skills].sort((a, b) => count(b.key) - count(a.key) || byTitle(a, b));
}

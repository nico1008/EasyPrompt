import "server-only";
import { popularSkills } from "./popular";
import { catalogKeys, parseSkill } from "./catalog";
import { ANTHROPIC, skillSource } from "./source";

// Read only upstream metadata. Never follow redirects or persist Skill files.
async function readHeader(url: string, limit: number, signal: AbortSignal) {
  try {
    const response = await fetch(url, {
      cache: "no-store", redirect: "error", signal,
      headers: { Range: `bytes=0-${limit - 1}` },
    });
    if (response.status === 404) return null;
    if (!response.ok || !response.body) return undefined;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let text = "";
    try {
      while (limit > 0) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value.subarray(0, limit), { stream: true });
        limit -= value.length;
      }
      return text + decoder.decode();
    } finally {
      await reader.cancel();
    }
  } catch (error) {
    if (signal.aborted || error instanceof TypeError) return undefined;
    throw error;
  }
}

// null means missing/invalid. undefined means GitHub could not be reached.
export async function readSkill(key: string, signal = AbortSignal.timeout(4500)) {
  const source = skillSource(key);
  if (!source || key !== source.key) return null;
  const markdown = await readHeader(source.raw, 8192, signal);
  return typeof markdown === "string" ? parseSkill(key, markdown) : markdown;
}

async function readAnthropicKeys(signal: AbortSignal) {
  const manifest = await readHeader(
    `https://raw.githubusercontent.com/${ANTHROPIC}/main/.claude-plugin/marketplace.json`,
    65536, signal
  );
  if (!manifest) return null;
  let keys;
  try {
    keys = catalogKeys(JSON.parse(manifest));
  } catch {
    console.warn("Invalid Anthropic marketplace manifest");
    return null;
  }
  if (!keys.length || keys.length > 100) return null;
  return keys;
}

const popularKeys = popularSkills.map(skill => skill.key);

export async function readCatalogKeys(signal: AbortSignal) {
  const anthropic = await readAnthropicKeys(signal);
  return { keys: [...popularKeys, ...(anthropic ?? [])], partial: !anthropic };
}

async function readCollection(keys: string[], signal: AbortSignal) {
  const skills = [];
  for (let start = 0; start < keys.length && !signal.aborted; start += 6) {
    const batch = await Promise.all(keys.slice(start, start + 6).map(key => readSkill(key, signal)));
    for (const skill of batch) if (skill) skills.push(skill);
  }
  return { skills, partial: keys.length !== skills.length };
}

export async function readCatalog() {
  const signal = AbortSignal.timeout(5500);
  const [popular, anthropic] = await Promise.all([
    readCollection(popularKeys, signal),
    readAnthropicKeys(signal).then(keys => keys ? readCollection(keys, signal) : null),
  ]);
  return {
    skills: [...popular.skills, ...(anthropic?.skills ?? [])],
    partial: popular.partial || !anthropic || anthropic.partial,
  };
}

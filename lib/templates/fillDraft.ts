import type { TemplateAnswers, TemplateDefinition, TemplateKey } from "./model";
import { TEMPLATE_LIMITS } from "./schema";

export const FILL_DRAFT_VERSION = 1 as const;
export const FILL_DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
export const LOCAL_DRAFT_BUDGET_BYTES = 2 * 1024 * 1024;
const PREFIX = "easyprompt.template-fill.v1";
const EASYPROMPT_STORAGE_PREFIX = "easyprompt.";

export type FillDraft = {
  version: typeof FILL_DRAFT_VERSION;
  template_key: TemplateKey;
  revision_key: string;
  answers: TemplateAnswers;
  input_types: Record<string, "input" | "optional_toggle">;
  saved_at: string;
};

export function templateRevisionKey(definition: TemplateDefinition): string {
  return definition.revision.source_kind === "curated"
    ? `curated-${definition.revision.content_revision}`
    : `user-${definition.revision.revision_id}`;
}

export function fillSessionKey(definition: TemplateDefinition): string {
  return `${PREFIX}.session.${definition.identity.template_key}.${templateRevisionKey(definition)}`;
}

export function durableFillKey(definition: TemplateDefinition): string {
  return `${PREFIX}.durable.${definition.identity.template_key}.${templateRevisionKey(definition)}`;
}

export function durableFillPrefix(templateKey: TemplateKey): string {
  return `${PREFIX}.durable.${templateKey}.`;
}

export function fillAuthReturnPath(href: string, id: string): string {
  const url = new URL(href);
  url.searchParams.set("restoreDraft", "1");
  url.searchParams.set("fillId", id);
  return `${url.pathname}${url.search}${url.hash}`;
}

function authFillKey(definition: TemplateDefinition, id: string): string {
  return `${durableFillKey(definition)}.auth.${id}`;
}

export function makeFillDraft(definition: TemplateDefinition, answers: TemplateAnswers): FillDraft {
  const input_types: FillDraft["input_types"] = {};
  for (const block of definition.document.blocks) {
    if (block.kind === "input" || block.kind === "optional_toggle") input_types[block.id] = block.kind;
  }
  return {
    version: FILL_DRAFT_VERSION,
    template_key: definition.identity.template_key,
    revision_key: templateRevisionKey(definition),
    answers,
    input_types,
    saved_at: new Date().toISOString(),
  };
}

export function parseFillDraft(raw: string | null, now = Date.now()): FillDraft | null {
  if (!raw || raw.length * 2 > LOCAL_DRAFT_BUDGET_BYTES) return null;
  try {
    const value = JSON.parse(raw) as Partial<FillDraft>;
    const savedAt = Date.parse(String(value.saved_at ?? ""));
    if (
      value.version !== FILL_DRAFT_VERSION ||
      typeof value.template_key !== "string" ||
      typeof value.revision_key !== "string" ||
      !value.answers ||
      typeof value.answers !== "object" ||
      Array.isArray(value.answers) ||
      !value.input_types ||
      typeof value.input_types !== "object" ||
      Array.isArray(value.input_types) ||
      !Number.isFinite(savedAt) ||
      now - savedAt > FILL_DRAFT_MAX_AGE_MS
    ) return null;
    return value as FillDraft;
  } catch {
    return null;
  }
}

export function compatibleDraftAnswers(
  draft: FillDraft,
  definition: TemplateDefinition
): { answers: TemplateAnswers; restored: number; skipped: number } {
  const answers: TemplateAnswers = {};
  let restored = 0;
  let skipped = 0;
  const current = new Map(definition.document.blocks.map((block) => [block.id, block]));
  for (const [id, value] of Object.entries(draft.answers)) {
    const block = current.get(id);
    if (!block?.enabled || draft.input_types[id] !== block.kind) {
      skipped += 1;
      continue;
    }
    if (
      (block.kind === "input" && typeof value === "string" && value.length <= TEMPLATE_LIMITS.answer &&
        (block.input_type !== "single_choice" || !value || block.options?.includes(value))) ||
      (block.kind === "optional_toggle" && typeof value === "boolean")
    ) {
      answers[id] = value;
      restored += 1;
    } else skipped += 1;
  }
  return { answers, restored, skipped };
}

type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

/** Some browsers deny even access to the storage property. */
export function fillStorage(kind: "localStorage" | "sessionStorage"): Storage | null {
  try {
    return window[kind];
  } catch {
    return null;
  }
}

export function readActiveFill(
  storage: DraftStorage | null,
  definition: TemplateDefinition,
  authId?: string
): FillDraft | null {
  if (!storage) return null;
  const key = authId ? authFillKey(definition, authId) : fillSessionKey(definition);
  try {
    const draft = parseFillDraft(storage.getItem(key));
    if (!draft || draft.template_key !== definition.identity.template_key ||
      draft.revision_key !== templateRevisionKey(definition)) return null;
    if (authId) storage.removeItem(key);
    return draft;
  } catch {
    return null;
  }
}

export function newestFillDraft(storage: DraftStorage | null, templateKey: TemplateKey): FillDraft | null {
  if (!storage) return null;
  const prefix = durableFillPrefix(templateKey);
  let newest: FillDraft | null = null;
  try {
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const key = storage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const draft = parseFillDraft(storage.getItem(key));
      if (!draft) {
        storage.removeItem(key);
      } else if (draft.template_key === templateKey && key === prefix + draft.revision_key &&
        (!newest || Date.parse(draft.saved_at) > Date.parse(newest.saved_at))) {
        newest = draft;
      }
    }
  } catch {
    return null;
  }
  return newest;
}

/** Remove expired fill drafts before enforcing the shared EasyPrompt local budget. */
export function pruneExpiredFillDrafts(storage: DraftStorage, now = Date.now()): void {
  const remove: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key?.startsWith(`${PREFIX}.durable.`)) continue;
    if (!parseFillDraft(storage.getItem(key), now)) remove.push(key);
  }
  remove.forEach((key) => storage.removeItem(key));
}

export function writeDurableFillDraft(
  storage: DraftStorage | null,
  definition: TemplateDefinition,
  answers: TemplateAnswers,
  authId?: string
): "saved" | "too_large" | "storage_failed" {
  if (!storage) return "storage_failed";
  try {
    pruneExpiredFillDrafts(storage);
    const key = authId ? authFillKey(definition, authId) : durableFillKey(definition);
    const value = JSON.stringify(makeFillDraft(definition, answers));
    let bytes = key.length * 2 + value.length * 2;
    for (let index = 0; index < storage.length; index += 1) {
      const existingKey = storage.key(index);
      if (!existingKey?.startsWith(EASYPROMPT_STORAGE_PREFIX) || existingKey === key) continue;
      bytes += existingKey.length * 2 + (storage.getItem(existingKey)?.length ?? 0) * 2;
    }
    if (bytes > LOCAL_DRAFT_BUDGET_BYTES) return "too_large";
    storage.setItem(key, value);
    return "saved";
  } catch {
    return "storage_failed";
  }
}

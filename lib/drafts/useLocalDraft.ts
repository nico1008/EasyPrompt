"use client";

/* Generic autosave/restore glue for a single localStorage value. SSR-safe: the
 * form renders with its server-computed value first, then this hook restores a
 * stored draft *after mount* (no hydration mismatch — same pattern as the
 * premium client and useSupabaseUser). Writes are debounced; an empty payload
 * clears its draft rather than persisting noise.
 *
 * useDraft (Answers) and useNotebookDraft (BlockDoc) are thin wrappers over
 * this — the serialize/parse pair makes it value-type-agnostic. */

import { useCallback, useEffect, useRef } from "react";

const DEBOUNCE_MS = 400;
export type DraftStatus = "saved" | "too-big" | "unavailable";

export function useLocalDraft<T>(opts: {
  /** localStorage key (already namespaced by the caller). */
  key: string;
  /** Off when reopening a saved item (the saved row wins) or when disabled. */
  enabled: boolean;
  /** Persist without restoring when the server remains authoritative (crash protection). */
  restore?: boolean;
  /** Flush edits on navigation for Build documents, including a fast Back click. */
  flushOnExit?: boolean;
  /** Current value to persist. */
  value: T;
  /** Whether there's content worth keeping (skip storing empty drafts). */
  hasContent: boolean;
  /** Serialize for storage, or null if too big / not worth keeping. */
  serialize: (value: T) => string | null;
  /** Parse a stored string back into a value. Corrupt/oversized → null. */
  parse: (raw: string | null | undefined) => T | null;
  /** Called once on mount with a restored draft, if one exists. */
  onRestore: (value: T) => void;
  onStatus?: (status: DraftStatus) => void;
}) {
  const { key, enabled, restore = true, value, hasContent, serialize, parse, onRestore, onStatus } = opts;
  const pendingWrite = useRef<(() => boolean) | null>(null);
  const restoring = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;
  const serializeRef = useRef(serialize);
  serializeRef.current = serialize;
  const parseRef = useRef(parse);
  parseRef.current = parse;
  const onStatusRef = useRef(onStatus);
  onStatusRef.current = onStatus;

  // Never write the initial blank value over a draft during mount or Strict Mode replay.
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (restore) {
      let raw: string | null = null;
      try {
        raw = window.localStorage.getItem(key);
      } catch {
        onStatusRef.current?.("unavailable");
      }
      const draft = parseRef.current(raw);
      restoring.current = Boolean(draft);
      if (draft) {
        onRestoreRef.current(draft);
        onStatusRef.current?.("saved");
      }
    }
  }, [key, enabled, restore]);

  const clear = useCallback(() => {
    pendingWrite.current = null;
    window.clearTimeout(timer.current);
    try {
      window.localStorage.removeItem(key);
    } catch {
      onStatusRef.current?.("unavailable");
    }
  }, [key]);

  // Sign-in navigation must flush the same payload as autosave, without the debounce.
  const persistNow = useCallback(() => {
    if (!enabled) return true;
    pendingWrite.current = null;
    window.clearTimeout(timer.current);
    if (!hasContent) {
      clear();
      return true;
    }
    const serialized = serializeRef.current(value);
    if (!serialized) {
      onStatusRef.current?.("too-big");
      return false;
    }
    try {
      window.localStorage.setItem(key, serialized);
    } catch {
      onStatusRef.current?.("unavailable");
      return false;
    }
    onStatusRef.current?.("saved");
    return true;
  }, [clear, enabled, hasContent, key, value]);

  useEffect(() => {
    if (!enabled) return;
    if (restoring.current) {
      restoring.current = false;
      return;
    }
    pendingWrite.current = persistNow;
    timer.current = window.setTimeout(persistNow, DEBOUNCE_MS);
    return () => window.clearTimeout(timer.current);
  }, [enabled, persistNow]);

  useEffect(() => {
    if (!enabled || !opts.flushOnExit) return;
    const flush = () => { pendingWrite.current?.(); };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [enabled, opts.flushOnExit, key]);

  return { clear, persistNow };
}

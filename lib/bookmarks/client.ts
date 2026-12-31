"use client";

/* Client-side bookmark read for BookmarkButton on the statically-generated
 * catalog, so the initial on/off state shows without making those pages dynamic
 * (same client-hydrate pattern as the ratings client). Read only — the toggle
 * stays in the Zod-validated server action. Callers invoke this only when a user
 * is signed in. */

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { BookmarkTarget } from "./schema";

// Cards mounted in the same render share one owner-scoped read per kind.
type Pending = { key: string; resolve: (value: boolean) => void; reject: (reason: unknown) => void };
const batches = new Map<BookmarkTarget["kind"], Pending[]>();

export function fetchIsBookmarked({ kind, key }: BookmarkTarget): Promise<boolean> {
  if (!isSupabaseConfigured()) return Promise.resolve(false);
  return new Promise((resolve, reject) => {
    const pending = batches.get(kind);
    if (pending) {
      pending.push({ key, resolve, reject });
      return;
    }
    const batch = [{ key, resolve, reject }];
    batches.set(kind, batch);
    queueMicrotask(async () => {
      batches.delete(kind);
      try {
        const { data, error } = await createClient()
          .from("bookmarks")
          .select("target_key")
          .eq("target_kind", kind)
          .in("target_key", batch.map(item => item.key));
        if (error) throw error;
        const keys = new Set(data.map(row => row.target_key));
        for (const item of batch) item.resolve(keys.has(item.key));
      } catch (error) {
        for (const item of batch) item.reject(error);
      }
    });
  });
}

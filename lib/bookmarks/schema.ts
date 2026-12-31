import { skillSource } from "@/lib/skills/source";
/* Validation for bookmarks. Pure — shared by the toggle action, the client read
 * helper, and tests. A bookmark is a lightweight pointer to a public Template or
 * Prompt, saved to "My Library" (Favorites) for quick reuse
 * (distinct from saved_prompts, which store a user's composed answers). The
 * `target_kind`/`target_key` columns are plain text; the database check constraint
 * mirrors the accepted kinds. */

import { z } from "zod";

export const bookmarkTargetSchema = z.object({
  kind: z.enum(["catalog", "example_prompt", "user_template", "user_prompt", "catalog_workflow", "user_workflow", "skill"]),
  key: z.string().trim().min(1).max(120),
}).refine(({ kind, key }) => kind !== "skill" || skillSource(key)?.key === key);

export type BookmarkTarget = z.infer<typeof bookmarkTargetSchema>;

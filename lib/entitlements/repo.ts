import "server-only";

/* Read helper for account-bound Pro entitlements. RLS scopes the query to the
 * signed-in owner. Returns the *active* entitlement (no row, or an expired
 * `pass`, both read as "no Pro"). */

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import type { Plan } from "@/lib/access/code";

export type EntitlementRow = Database["public"]["Tables"]["entitlements"]["Row"];

export type ActiveEntitlement = { plan: Plan; entExp?: string };

/** Null means no active plan. Undefined means the status could not be verified. */
export async function getEntitlement(): Promise<ActiveEntitlement | null | undefined> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("entitlements").select("plan, ent_exp").maybeSingle();
  if (error) return undefined;
  if (!data) return null;

  // A `pass` with a past ent_exp is no longer active.
  if (data.ent_exp && Date.parse(data.ent_exp) <= Date.now()) return null;

  return { plan: data.plan, entExp: data.ent_exp ?? undefined };
}

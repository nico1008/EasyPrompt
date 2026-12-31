import "server-only";
import { withSupabaseDeadline } from "./deadline";

/* Server Supabase client for Server Components, Server Actions and Route
 * Handlers. `import "server-only"` keeps it out of the client bundle (same
 * guard the premium boosters use).
 *
 * Next 15: cookies() is async, so this factory is async too. The setAll
 * try/catch swallows the "can't set cookies from a Server Component" error —
 * that's expected; middleware refreshes protected routes, /api/account-state handles public visits.
 *
 * Always authorize with getServerUser()/supabase.auth.getUser() (which
 * revalidates the JWT against Supabase), never getSession() (which trusts the
 * cookie as-is). */

import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";
import type { Database } from "./types";
import { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } from "./env";

export async function createClient(signal?: AbortSignal) {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured (missing NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY)."
    );
  }
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl()!, supabaseAnonKey()!, {
    global: signal ? { fetch: (input, init) => fetch(input, { ...init, signal }) } : undefined,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        if (signal?.aborted) return;
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          /* Set from a Server Component — ignore; middleware handles refresh. */
        }
      },
    },
  });
}

/** Only for optional catalog data. Account writes and detail lookups have their own contracts. */
export function catalogReadSignal(): AbortSignal {
  return AbortSignal.timeout(3_000);
}

/** A sessionless, cookie-FREE anon client for PUBLIC reads — the security-definer
 *  RPCs (community_*, public_profile*, published_*) are granted to `anon` and never
 *  depend on the caller's session. Using this instead of createClient() keeps the
 *  public detail routes free of `cookies()`, which otherwise throws
 *  DYNAMIC_SERVER_USAGE on routes that also use generateStaticParams (e.g.
 *  /prompts/[slug]) because reading a dynamic API in a statically-rendered route is
 *  disallowed. Synchronous (no cookie store to await). */
export function createPublicClient() {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured (missing NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY)."
    );
  }
  return createSupabaseJsClient<Database>(supabaseUrl()!, supabaseAnonKey()!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** The authenticated, JWT-revalidated user, or null. Safe to call when
 *  Supabase is unconfigured (returns null) so layouts/nav can call it freely. */
export async function getServerUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const result = await withSupabaseDeadline(async signal => {
      const supabase = await createClient(signal);
      return supabase.auth.getUser();
    });
    return result?.data.user ?? null;
  } catch {
    return null;
  }
}

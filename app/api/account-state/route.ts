import { withSupabaseDeadline } from "@/lib/supabase/deadline";
import { cookies } from "next/headers";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const NO_STORE = { "Cache-Control": "no-store", "Content-Type": "application/json" };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: NO_STORE });
}

export async function GET(): Promise<Response> {
  if (!isSupabaseConfigured()) return json({ configured: false, user: null });

  const result = await withSupabaseDeadline(readAccount);
  return result ?? json({ configured: true, user: null }, 503);
}

async function readAccount(signal: AbortSignal) {
  const supabase = await createClient(signal);
  const {
    data: { user }, error,
  } = await supabase.auth.getUser();

  if (signal.aborted || (error && (isAuthRetryableFetchError(error) || (error.status ?? 0) >= 500))) {
    return json({ configured: true, user: null }, 503);
  }

  const jar = await cookies();
  if (!user) {
    if (jar.has("easyprompt.auth")) jar.delete("easyprompt.auth");
    return json({ configured: true, user: null });
  }
  jar.set("easyprompt.auth", "1", {
    path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  });

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) return json({ configured: true, user: null }, 503);

  return json({
    configured: true,
    user: {
      email: user.email ?? "",
      profile: {
        username: profile?.username ?? null,
      },
    },
  });
}

import { createServerClient } from "@supabase/ssr";
import { createClient, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { shareSlugSchema } from "@/lib/notebooks/share";
import { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } from "./env";

function unavailable(operation: string) {
  console.warn("Supabase routing check unavailable", operation);
  return new NextResponse("Service temporarily unavailable. Please try again shortly.", {
    status: 503,
    headers: { "Cache-Control": "private, no-store", "Retry-After": "15" },
  });
}

async function checkRoute(request: NextRequest, signal: AbortSignal) {
  const { pathname } = request.nextUrl;
  const global = { fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, signal }) };

  if (pathname.startsWith("/p/")) {
    const slug = shareSlugSchema.safeParse(pathname.slice(3));
    if (!slug.success) return NextResponse.next();
    // The status RPC is public. Never refresh a visitor's session to check it.
    const client = createClient(supabaseUrl()!, supabaseAnonKey()!, {
      global, auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.rpc("template_route_status", { p_slug: slug.data });
    if (error || (data !== "deleted" && data !== "unavailable")) return unavailable("template_route_status");
    if (data !== "deleted") return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = "/templates/removed";
    url.search = "";
    return NextResponse.rewrite(url, { status: 410 });
  }

  let response = NextResponse.next({ request });
  const client = createServerClient(supabaseUrl()!, supabaseAnonKey()!, {
    global,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies) {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user }, error } = await client.auth.getUser();
  if (error && (isAuthRetryableFetchError(error) || (error.status ?? 0) >= 500)) {
    return unavailable("getUser");
  }
  if (user) return response;

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", pathname + request.nextUrl.search);
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
  return redirect;
}

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  if (!isSupabaseConfigured()) return NextResponse.next();

  // Bound the entire check, including SDK retries and token refresh backoff.
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<NextResponse>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(unavailable("deadline"));
    }, 4000);
  });
  try {
    return await Promise.race([checkRoute(request, controller.signal), deadline]);
  } finally {
    clearTimeout(timer!);
  }
}

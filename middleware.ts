import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export function middleware(request: NextRequest) {
  return updateSession(request);
}

// Public navigation refreshes cookies in /api/account-state after hydration.
// Only protected pages and the public Template tombstone check need routing work.
export const config = {
  runtime: "nodejs",
  matcher: ["/my/:path*", "/settings/:path*", "/p/:slug"],
};

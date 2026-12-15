import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { safeAuthRedirect } from "@/lib/auth/redirects";
import { AuthShell, NotConfigured } from "../shell";
import { AuthForm } from "../AuthForms";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (!isSupabaseConfigured()) return <NotConfigured />;

  const { next, error } = await searchParams;
  const nextPath = safeAuthRedirect(next);
  const user = await getServerUser();
  if (user) redirect(nextPath);

  return (
    <AuthShell mode="login" title="Welcome back"
      subtitle={nextPath === "/my" ? "Log in to continue to My Library." : "Log in to return to your work."}>
      <AuthForm mode="login" next={nextPath} expired={error === "confirm"} />
    </AuthShell>
  );
}

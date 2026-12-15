import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AuthShell, NotConfigured } from "../shell";
import { AuthForm } from "../AuthForms";

export const metadata: Metadata = {
  title: "Set a new password",
  robots: { index: false, follow: false },
};

/* The user lands here from the recovery email link, which first hits
   /auth/confirm — that exchanges the recovery token and establishes a session,
   then redirects here. updatePasswordAction then sets the new password. */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (!isSupabaseConfigured()) return <NotConfigured />;

  return (
    <AuthShell mode="reset" title="Set a new password"
      subtitle="Choose a password for your EasyPrompt account.">
      <AuthForm mode="reset" next={next} />
    </AuthShell>
  );
}

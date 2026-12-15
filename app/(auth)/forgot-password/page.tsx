import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AuthShell, NotConfigured } from "../shell";
import { AuthForm } from "../AuthForms";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (!isSupabaseConfigured()) return <NotConfigured />;

  return (
    <AuthShell mode="forgot" title="Forgot your password?"
      subtitle="Enter your email to request a reset link.">
      <AuthForm mode="forgot" next={next} />
    </AuthShell>
  );
}

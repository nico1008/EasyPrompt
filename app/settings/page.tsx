import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForms } from "../account/AccountForms";
import { ProSection } from "../account/ProSection";
import { createClient, getServerUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getEntitlement } from "@/lib/entitlements/repo";
import "./settings.css";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  if (!isSupabaseConfigured()) redirect("/");
  const user = await getServerUser();
  if (!user) redirect("/login?next=/settings");

  const supabase = await createClient();
  const [{ data: profile, error }, entitlement] = await Promise.all([
    supabase.from("profiles").select("username, bio").eq("id", user.id).single(),
    getEntitlement(),
  ]);

  return (
    <main className="settings-page">
      <AccountForms username={profile?.username ?? ""} bio={profile?.bio ?? ""}
        email={user.email} profileUnavailable={Boolean(error)} key={user.id}>
        <ProSection unavailable={entitlement === undefined} currentPlan={entitlement?.plan ?? null} entExp={entitlement?.entExp} />
      </AccountForms>
    </main>
  );
}

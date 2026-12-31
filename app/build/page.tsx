import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import "./overview.css";
import { BuildChoices } from "./BuildChoices";
import { Icon } from "@/components/Icon";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getServerUser } from "@/lib/supabase/server";
import { listNotebooks } from "@/lib/notebooks/repo";
import { listUserTemplates } from "@/lib/userTemplates/repo";
import { listSavedPrompts } from "@/lib/savedPrompts/repo";
import { listUserWorkflows } from "@/lib/userWorkflows/repo";
import { buildLibrary } from "@/lib/library/list";
import { objectMeta } from "@/lib/library/objectMeta";

export const metadata: Metadata = {
  title: "Build or import",
  description:
    "Create a reusable Template, write a Prompt, organize a Workflow, or import a Skill from GitHub.",
};

export default async function BuildOverviewPage() {
  const accountsOn = isSupabaseConfigured();
  const user = accountsOn ? await getServerUser() : null;

  return (
    <main className="build-overview">
      <div className="bo-wrap">
        <BuildChoices />
        {user ? <Suspense fallback={<p role="status">Loading recent work…</p>}><RecentCreations /></Suspense> : accountsOn ? (
          <p className="bo-signin">
            <Icon name="library" size={15} />
            <span><Link href="/login?next=/build">Log in</Link> to keep your work in My Library across devices.</span>
          </p>
        ) : null}
      </div>
    </main>
  );
}

async function RecentCreations() {
  const [notebooks, userTemplates, prompts, workflows] = await Promise.all([
    listNotebooks(),
    listUserTemplates(),
    listSavedPrompts(),
    listUserWorkflows(),
  ]);
  const items = buildLibrary({ notebooks, userTemplates, prompts, workflows }).slice(0, 6);

  if (!items.length) return null;

  return (
    <div className="bo-recent">
      <div className="bo-recent-head">
        <h2>Your recent work</h2>
        <Link className="bo-viewall" href="/my">
          View all in My Library →
        </Link>
      </div>
      <div className="bo-list">
        {items.map((it) => (
          <div className={`bo-row bo-${it.objectType}`} key={it.key}>
            <Link href={it.editHref ?? it.primaryHref}>
              <span className="bo-mark"><Icon name={objectMeta(it.objectType).icon} size={16} /></span>
              <strong>{it.title}</strong>
              <small>{objectMeta(it.objectType).label}</small>
              <span className="bo-go"><span>{it.editHref ? "Edit" : "Open"}</span><Icon name="arrow-right" size={14} /></span>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

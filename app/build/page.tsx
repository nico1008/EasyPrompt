import type { Metadata } from "next";
import Link from "next/link";
import "./overview.css";
import { CrosshairCard } from "@/components/CrosshairCard";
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
  title: "Build a Template, Prompt, or Workflow",
  description:
    "Create a reusable Template, write a Prompt, or organize a Workflow.",
};

const CHOICES = [
  {
    href: "/build/template",
    tone: "template" as const,
    icon: "list" as const,
    title: "New Template",
    sub: "Reusable inputs",
    blurb:
      "Define the inputs once. Fill them in each time you need a tailored Prompt.",
  },
  {
    href: "/build/prompt",
    tone: "prompt" as const,
    icon: "code" as const,
    title: "New Prompt",
    sub: "Ready-to-use text",
    blurb: "Write and preview Markdown, then copy your Prompt or keep it in My Library.",
  },
  {
    href: "/build/workflow",
    tone: "workflow" as const,
    icon: "book" as const,
    title: "New Workflow",
    sub: "Multi-step playbook",
    blurb: "Connect Templates, Prompts, and inline instructions into a sequence of steps.",
  },
];

export default async function BuildOverviewPage() {
  const accountsOn = isSupabaseConfigured();
  const user = accountsOn ? await getServerUser() : null;

  return (
    <main className="build-overview">
      <div className="bo-wrap">
        <div className="bo-head">
          <h1>What do you want to build?</h1>
          <p>Choose a format to open its editor.</p>
        </div>

        <div className="bo-choices">
          {CHOICES.map((c) => (
            <Link key={c.href} href={c.href} className={`bo-choice bo-choice-${c.tone}`}>
              <div className="bo-choice-head">
                <span className="bo-choice-ic">
                  <Icon name={c.icon} size={20} />
                </span>
                <span className="bo-choice-heading">
                  <span className="bo-choice-title">{c.title}</span>
                  <span className="bo-choice-sub">{c.sub}</span>
                </span>
              </div>
              <p className="bo-choice-blurb">{c.blurb}</p>
              <span className="bo-choice-go">
                Open editor <Icon name="arrow-right" size={14} />
              </span>
            </Link>
          ))}
        </div>

        {user ? (
          <RecentCreations />
        ) : accountsOn ? (
          <CrosshairCard className="panel bo-signin">
            <p>
              <Link href="/login?next=/build">Log in</Link> to keep your work, see everything you’ve
              made, and pick up where you left off.
            </p>
          </CrosshairCard>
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

  if (items.length === 0) {
    return (
      <div className="bo-recent">
        <div className="bo-recent-head">
          <h2>Your recent work</h2>
        </div>
        <CrosshairCard className="panel bo-empty">
          <span className="bo-empty-ic">
            <Icon name="star" size={20} />
          </span>
          <div>
            <strong>Nothing here yet.</strong>
            <p>Create a Template, Prompt, or Workflow to see it here.</p>
          </div>
        </CrosshairCard>
      </div>
    );
  }

  return (
    <div className="bo-recent">
      <div className="bo-recent-head">
        <h2>Your recent work</h2>
        <Link className="bo-viewall" href="/my">
          View all in My Library →
        </Link>
      </div>
      <div className="bo-recent-list">
        {items.map((it) => (
          <div key={it.key} className="bo-recent-row panel">
            <span className="bo-recent-name">
              <span className={`bo-type bo-type-${it.objectType}`}>
                <Icon name={objectMeta(it.objectType).icon} size={11} />
                {objectMeta(it.objectType).label}
              </span>
              {it.title}
            </span>
            <span className="bo-recent-meta">{it.meta}</span>
            <Link className="btn btn-ghost btn-sm" href={it.editHref ?? it.primaryHref}>
              Edit
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

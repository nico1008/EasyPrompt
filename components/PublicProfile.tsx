"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "./Icon";
import { BookmarkButton } from "./BookmarkButton";
import { ReputationBadge } from "./ReputationBadge";
import { ShareProfileButton } from "./ShareProfileButton";
import { useSupabaseAccount } from "@/lib/supabase/useUser";
import { objectMeta } from "@/lib/library/objectMeta";
import { compactNumber } from "@/lib/metrics/format";
import type { PublicProfile as Profile, PublicProfileItem } from "@/lib/profiles/repo";

const formats = {
  template: { path: "/p/", kind: "user_template", fallback: "Open this Template to fill in your own details." },
  prompt: { path: "/prompts/", kind: "user_prompt", fallback: "Open this Prompt to read or copy it." },
  workflow: { path: "/w/", kind: "user_workflow", fallback: "Open this Workflow to explore the steps." },
} as const;
const types = ["template", "prompt", "workflow"] as const;
const month = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function WorkCard({ item }: { item: PublicProfileItem }) {
  const format = formats[item.objectType];
  const meta = objectMeta(item.objectType);
  return (
    <article className={"creator-item " + meta.tone}>
      <div className="creator-item-head">
        <span><i><Icon name={meta.icon} size={16} /></i>{meta.label}</span>
        <BookmarkButton compact target={{ kind: format.kind, key: item.slug }} />
      </div>
      <h3><Link href={format.path + item.slug}>{item.title?.trim() || "Untitled " + meta.label}</Link></h3>
      <p>{item.blurb?.trim() || format.fallback}</p>
      <footer>
        {item.category && <span>{item.category}</span>}
        {item.uses > 0 && <span><Icon name="zap" size={13} />{compactNumber(item.uses)} {item.uses === 1 ? "use" : "uses"}</span>}
        <time dateTime={item.updatedAt}>Updated {date.format(new Date(item.updatedAt))}</time>
      </footer>
    </article>
  );
}

export function PublicProfile({ profile, items }: { profile: Profile; items: PublicProfileItem[] }) {
  const [type, setType] = useState<"all" | PublicProfileItem["objectType"]>("all");
  const [query, setQuery] = useState("");
  // This only changes the shortcuts. All reads on this page are public.
  const owner = useSupabaseAccount()?.profile.username === profile.username;
  const totalUses = items.reduce((sum, item) => sum + item.uses, 0);
  const filters = types.map(id => ({
    id, count: items.filter(item => item.objectType === id).length,
  })).filter(filter => filter.count);
  const term = query.trim().toLowerCase();
  const matches = items.filter(item => (type === "all" || item.objectType === type) &&
    (!term || [item.title, item.category, item.blurb].some(part => part?.toLowerCase().includes(term))));

  return (
    <main className="profile-page">
      <header className="creator-head">
        <div className="creator-initial" aria-hidden="true">{profile.username[0].toUpperCase()}</div>
        <div className="creator-identity">
          <div className="creator-name">
            <h1>{profile.username}</h1>
            <ReputationBadge reputation={profile.reputation} />
          </div>
          <div className="creator-meta">
            <span>Member since {month.format(new Date(profile.createdAt))}</span>
            {totalUses > 0 && <span>{compactNumber(totalUses)} {totalUses === 1 ? "use" : "uses"}</span>}
          </div>
          {profile.bio?.trim() && <p>{profile.bio}</p>}
          <div className="creator-actions">
            {owner && <Link className="btn btn-sm btn-primary" href="/settings"><Icon name="edit" size={15} /> Edit profile</Link>}
            <ShareProfileButton username={profile.username} />
          </div>
        </div>
        <img src="/art/creator.png" alt="" width="450" height="208" />
      </header>

      <section className="creator-work" aria-label="Public work">
        <div className="creator-heading">
          <h2>Public work <span aria-live="polite">{matches.length}{matches.length !== items.length && " of " + items.length}</span></h2>
          {items.length > 3 && (
            <div className="creator-search">
              <Icon name="search" size={16} />
              <input aria-label="Search public work" value={query} placeholder="Search public work"
                onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === "Escape") setQuery(""); }} />
              {query && <button aria-label="Clear search" onClick={event => {
                setQuery("");
                event.currentTarget.parentElement?.querySelector("input")?.focus();
              }}><Icon name="x" size={14} /></button>}
            </div>
          )}
        </div>
        {filters.length > 1 && (
          <div className="creator-filters" role="group" aria-label="Filter by format">
            <button aria-pressed={type === "all"} onClick={() => setType("all")}>All</button>
            {filters.map(({ id, count }) => <button key={id} aria-pressed={type === id} onClick={() => setType(id)}>
              {objectMeta(id).label}s <span>{count}</span>
            </button>)}
          </div>
        )}
        {!items.length ? (
          <div className="creator-empty panel">
            <h3>No public work yet</h3>
            <p>{owner ? "Open Manage in My Library to publish a Template, Prompt or Workflow here." :
              "This creator hasn’t published anything yet. Explore the catalog in the meantime."}</p>
            <Link className="btn btn-primary btn-sm" href={owner ? "/my" : "/templates"}>
              {owner ? "Open My Library" : "Browse Templates"} <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        ) : !matches.length ? (
          <div className="creator-empty panel">
            <h3>No matching work</h3>
            <p>Try a different search or show everything from this creator.</p>
            <button className="btn btn-ghost btn-sm" onClick={() => { setType("all"); setQuery(""); }}>Clear filters</button>
          </div>
        ) : (
          <div className="creator-grid">
            {matches.map(item => <WorkCard key={item.objectType + item.slug} item={item} />)}
          </div>
        )}
      </section>
    </main>
  );
}

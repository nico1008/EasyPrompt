"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { buildDraftKey, hasTemplateDraft, buildKinds, starterHref, starters, type BuildKind } from "@/lib/drafts/build";
import { parseNotebookDraft } from "@/lib/drafts/notebookDraft";

const formats = {
  template: { label: "Template", blurb: "Reuse the same instructions with different inputs each time." },
  prompt: { label: "Prompt", blurb: "Write a single request you can copy straight into an AI chat." },
  workflow: { label: "Workflow", blurb: "Guide someone through a task with steps, Templates and Prompts." },
};

function readTitle(kind: BuildKind, key: string) {
  const raw = localStorage.getItem(key);
  if (!raw) return;
  if (kind === "template") {
    const doc = parseNotebookDraft(raw);
    if (!doc || !hasTemplateDraft(doc)) return;
    return doc.title.trim() || "Untitled Template";
  }
  const value = JSON.parse(raw);
  if (kind === "prompt" && typeof value?.body === "string")
    return String(value.name || "").trim() || "Untitled Prompt";
  if (kind === "workflow" && Array.isArray(value?.document?.steps))
    return String(value.title || "").trim() || "Untitled Workflow";
}

export function BuildChoices() {
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    function refresh() {
      const next: Record<string, string> = {};
      let blocked = false;
      for (const kind of buildKinds) {
        for (const id of ["new", "new-from-" + starters[kind].slug]) {
          const key = buildDraftKey(kind, id);
          try {
            const title = readTitle(kind, key);
            if (title) next[key] = title;
          } catch (error) {
            if (!(error instanceof SyntaxError)) blocked = true;
          }
        }
      }
      setUnavailable(blocked);
      setTitles(next);
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);

  function discard(key: string) {
    if (!window.confirm(`Discard “${titles[key]}” from this browser? This cannot be undone.`)) return;
    try {
      localStorage.removeItem(key);
      const next = { ...titles };
      delete next[key];
      setTitles(next);
    } catch { setUnavailable(true); }
  }

  const discardButton = (key: string) => titles[key] && (
    <button className="bo-discard" type="button" aria-label={`Discard draft · ${titles[key]}`}
      title="Discard browser draft" onClick={() => discard(key)}>
      <Icon name="trash" size={15} />
    </button>
  );

  return (
    <>
      <header className="bo-head">
        <h1>Build or import</h1>
        <p>Start from scratch, edit an example or import a Skill. {unavailable ? "Browser storage is unavailable." : "Drafts stay in this browser."}</p>
      </header>
      <div className="bo-choices">
        {buildKinds.map(kind => {
          const key = buildDraftKey(kind);
          const { label, blurb } = formats[kind];
          return (
            <article key={kind} className={`bo-choice bo-${kind}`}>
              <Link href={`/build/${kind}`}>
                <picture>
                  <source media="(max-width: 800px)" srcSet={`/art/build-${kind}-compact.png`} width="224" height="132" />
                  <img src={`/art/build-${kind}.png`} width="640" height="264" alt="" />
                </picture>
                <h2>{label}</h2>
                <p>{blurb}</p>
                <span className="bo-go">
                  {titles[key] ? <><Icon name="clock" size={15} /><span title={titles[key]}>Resume · {titles[key]}</span></> :
                    <>New {label}<Icon name="arrow-right" size={15} /></>}
                </span>
              </Link>
              {discardButton(key)}
            </article>
          );
        })}
        <article className="bo-choice bo-skill">
          <Link href="/build/skill">
            <picture>
              <source media="(max-width: 800px)" srcSet="/art/build-skill-compact.png" width="224" height="132" />
              <img src="/art/build-skill.png" width="640" height="264" alt="" />
            </picture>
            <h2>Skill</h2>
            <p>Link an existing Skill from GitHub and keep up with changes at the source.</p>
            <span className="bo-go">Import Skill <Icon name="arrow-right" size={15} /></span>
          </Link>
        </article>
      </div>
      <section className="bo-examples">
        <h2>Start from an example</h2>
        <div className="bo-list">
          {buildKinds.map(kind => {
            const starter = starters[kind];
            const key = buildDraftKey(kind, "new-from-" + starter.slug);
            return (
              <div key={kind} className={`bo-row bo-${kind}`}>
                <Link href={starterHref(kind)}>
                  <span className="bo-mark"><Icon name={starter.icon} size={16} /></span>
                  <strong>{titles[key] || starter.title}</strong>
                  <small>{formats[kind].label}</small>
                  <span className="bo-go"><span>{titles[key] ? "Resume draft" : "Edit a copy"}</span><Icon name="arrow-right" size={14} /></span>
                </Link>
                {discardButton(key)}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

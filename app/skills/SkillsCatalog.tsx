"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { BookmarkButton } from "@/components/BookmarkButton";
import { useCatalogUrlState } from "@/lib/browse/useCatalogUrlState";
import { skillGroups, skillGroup, skillEntry } from "@/lib/skills/discovery";
import { popularSkill } from "@/lib/skills/popular";
import type { Skill } from "@/lib/skills/source";
import { ShareSkill } from "./ShareSkill";

const groups = ["All", ...skillGroups];
const defaults = { q: "", category: "All" };

export function SkillsCatalog({ skills, partial }: { skills: Skill[]; partial: boolean }) {
  const [values, setValues] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [shortcut, setShortcut] = useState("Ctrl K");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(location.search);
      const category = params.get("category");
      setValues({
        q: (params.get("q") ?? "").slice(0, 120),
        category: category && groups.includes(category) ? category : "All",
      });
    }
    function focusSearch(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        input.current?.focus();
      }
    }
    if (/Mac/.test(navigator.platform)) setShortcut("⌘ K");
    restore();
    setReady(true);
    window.addEventListener("keydown", focusSearch);
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("keydown", focusSearch);
      window.removeEventListener("popstate", restore);
    };
  }, []);
  useCatalogUrlState({ ready, values, defaults });
  const { q, category } = values;
  const terms = q.trim().toLowerCase().split(/\s+/);
  const results = skills.filter(skill => {
    const text = [skill.title, skillEntry(skill.key).keywords, skill.description].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  const inGroup = (name: string) => results.filter(skill => name === "All" || skillGroup(skill.key) === name);
  const matches = inGroup(category);
  const popular: Skill[] = [];
  const anthropic: Skill[] = [];
  for (const skill of matches) (popularSkill(skill.key) ? popular : anthropic).push(skill);
  const filtered = Boolean(q || category !== "All");
  function clear() {
    setValues(defaults);
    input.current?.focus();
  }
  return (
    <div className="catalog-width catalog-body">
      <div className="catalog-toolbar">
        <div className="catalog-search" role="search">
          <Icon name="search" size={20} />
          <input ref={input} placeholder="Search Skills by task or name…" aria-label="Search Skills"
            value={q} onChange={e => setValues({ ...values, q: e.target.value })} maxLength={120}
            onKeyDown={e => { if (e.key === "Escape") clear(); }} />
          {q ? <button aria-label="Clear search" onClick={() => {
            setValues({ ...values, q: "" }); input.current?.focus();
          }}><Icon name="x" size={18} /></button> : <kbd>{shortcut}</kbd>}
        </div>
        <Link className="btn btn-primary" href="/build/skill"><Icon name="plus" size={17} /> Import Skill</Link>
      </div>
      <div className="catalog-categories" role="group" aria-label="Category">
        {groups.filter(name => name === "All" || name === category || skills.some(skill => skillGroup(skill.key) === name)).map(name =>
          <button key={name} aria-pressed={category === name} onClick={() => setValues({ ...values, category: name })}>
            {name}<span>{inGroup(name).length}</span>
          </button>)}
      </div>
      {filtered && matches.length > 0 && (
        <div className="catalog-status">
          <span role="status">{matches.length} {matches.length === 1 ? "match" : "matches"}</span>
          <button onClick={clear}>Clear filters <Icon name="x" size={14} /></button>
        </div>
      )}
      {partial && <div className="catalog-empty" role="alert">Some Skills couldn’t load from GitHub. <a href="/skills">Try again</a></div>}
      {!matches.length && skills.length > 0 && <div className="catalog-empty">
        <Icon name="search" size={26} /><h2>No matching Skills</h2><button onClick={clear}>Show all Skills</button>
      </div>}
      {popular.length > 0 && (
        <section aria-labelledby="popular-skills">
          <div className="skills-origin">
            <h2 id="popular-skills"><Icon name="star" size={20} /> Popular Skills</h2>
            <span>By installs</span>
            <a href="https://www.skills.sh/" target="_blank" rel="noopener noreferrer"
              title="Top 10 outside Anthropic · All time · Dec 31, 2026">skills.sh <Icon name="external" size={16} /></a>
          </div>
          <SkillGrid skills={popular} />
        </section>
      )}
      {anthropic.length > 0 && (
        <section aria-labelledby="anthropic-skills">
          <div className="skills-origin">
            <h2 id="anthropic-skills"><img src="/brand/providers/claude.webp" alt="" width="23" height="23" /> Anthropic</h2>
            <span>{anthropic.length} {anthropic.length === 1 ? "Skill" : "Skills"}</span>
            <a href="https://github.com/anthropics/skills" target="_blank" rel="noopener noreferrer">GitHub <Icon name="external" size={16} /></a>
          </div>
          <SkillGrid skills={anthropic} />
        </section>
      )}
    </div>
  );
}

function SkillGrid({ skills }: { skills: Skill[] }) {
  return (
    <div className="catalog-grid">
      {skills.map(skill => {
        const entry = skillEntry(skill.key);
        const listing = popularSkill(skill.key);
        return (
          <article key={skill.key} className="skill-folder">
            <div className="skill-tab"><Icon name={entry.icon} size={15} />{skillGroup(skill.key)}</div>
            <div className="skill-paper">
              {listing && <div className="skill-publisher">
                <span>#{listing.rank}</span> {listing.publisher}
              </div>}
              <div className="skill-heading">
                <h3><Link href={entry.href} prefetch={false}>{skill.title}</Link></h3>
                <BookmarkButton compact target={{ kind: "skill", key: skill.key }} />
              </div>
              <p>{skill.description}</p>
              <div className="skill-bottom">
                <span>Open Skill <Icon name="arrow-right" size={15} /></span>
                <ShareSkill href={entry.href} />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

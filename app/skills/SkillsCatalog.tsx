"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { BookmarkButton } from "@/components/BookmarkButton";
import { useCatalogUrlState } from "@/lib/browse/useCatalogUrlState";
import { skillGroups, skillGroup, skillEntry } from "@/lib/skills/discovery";
import { sortSkills } from "@/lib/skills/popular";
import type { Skill } from "@/lib/skills/source";
import { ShareSkill } from "./ShareSkill";

const groups = ["All", ...skillGroups];
const defaults = { q: "", category: "All", sort: "name" };

function readFilters(params: Pick<URLSearchParams, "get">) {
  const category = params.get("category");
  return {
    q: (params.get("q") ?? "").slice(0, 120),
    category: category && groups.includes(category) ? category : defaults.category,
    sort: params.get("sort") === "popular" ? "popular" : defaults.sort,
  };
}

export function SkillsCatalog({ skills, partial, popularityAvailable }: {
  skills: Skill[]; partial: boolean; popularityAvailable: boolean;
}) {
  const params = useSearchParams();
  const [values, setValues] = useState(() => readFilters(params));
  const [ready, setReady] = useState(false);
  const [shortcut, setShortcut] = useState("Ctrl K");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function restore() {
      setValues(readFilters(new URLSearchParams(location.search)));
    }
    function focusSearch(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        input.current?.focus();
      }
    }
    if (/Mac/.test(navigator.platform)) setShortcut("⌘ K");
    setReady(true);
    window.addEventListener("keydown", focusSearch);
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("keydown", focusSearch);
      window.removeEventListener("popstate", restore);
    };
  }, []);
  useCatalogUrlState({ ready, values, defaults });
  const { q, category, sort } = values;
  const terms = q.trim().toLowerCase().split(/\s+/);
  const results = skills.filter(skill => {
    const text = [skill.title, skillEntry(skill.key).keywords, skill.description].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  const inGroup = (name: string) => results.filter(skill => name === "All" || skillGroup(skill.key) === name);
  const activeSort = popularityAvailable ? sort : "name";
  const matches = sortSkills(inGroup(category), activeSort);
  const filtered = Boolean(q || category !== "All");
  function clear() {
    setValues({ ...defaults, sort });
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
        <label className="skill-sort">
          <Icon name="sort" size={17} />
          <select aria-label="Sort Skills" value={activeSort} onChange={e => setValues({ ...values, sort: e.target.value })}>
            <option value="name">Name A–Z</option>
            <option value="popular" disabled={!popularityAvailable}>Most popular</option>
          </select>
        </label>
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
      {!popularityAvailable && sort === "popular" && (
        <p role="status">Popularity is temporarily unavailable. Showing Skills by name.</p>
      )}
      {partial && <div className="catalog-empty" role="alert">Some Skills couldn’t load from GitHub. <a href="/skills">Try again</a></div>}
      {!matches.length && skills.length > 0 && <div className="catalog-empty">
        <Icon name="search" size={26} /><h2>No matching Skills</h2><button onClick={clear}>Show all Skills</button>
      </div>}
      <SkillGrid skills={matches} />
    </div>
  );
}

function SkillGrid({ skills }: { skills: Skill[] }) {
  return (
    <div className="catalog-grid">
      {skills.map(skill => {
        const entry = skillEntry(skill.key);
        return (
          <article key={skill.key} className="skill-folder">
            <div className="skill-tab"><Icon name={entry.icon} size={15} />{skillGroup(skill.key)}</div>
            <div className="skill-paper">
              <div className="skill-heading">
                <h2><Link href={entry.href} prefetch={false}>{skill.title}</Link></h2>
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

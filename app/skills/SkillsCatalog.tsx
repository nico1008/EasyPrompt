"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { BookmarkButton } from "@/components/BookmarkButton";
import { skillFromLink, type Skill } from "@/lib/skills/source";
import { ShareSkill } from "./ShareSkill";

export function SkillsCatalog({ skills, partial }: { skills: Skill[]; partial: boolean }) {
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [url, setUrl] = useState("");
  const source = skillFromLink(url);
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = skills.filter(skill => {
    const text = [skill.title, skill.key, skill.description].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });

  return (
    <>
      <div className="skills-tools">
        <label>
          <Icon name="search" size={19} />
          <input type="search" placeholder="Search Skills by task or name" aria-label="Search Skills"
            value={query} onChange={e => setQuery(e.target.value)} maxLength={120} />
        </label>
        <button className="btn btn-primary" type="button" aria-expanded={adding}
          aria-controls="skill-import" onClick={() => setAdding(!adding)}>
          <Icon name={adding ? "x" : "plus"} size={17} />{adding ? "Close" : "Add from GitHub"}
        </button>
      </div>
      <section id="skill-import" hidden={!adding} className="skill-panel">
        <label htmlFor="github-link">Public GitHub folder or SKILL.md link</label>
        <div>
          <input className="input" id="github-link" type="url" placeholder="https://github.com/…"
            value={url} maxLength={512} onChange={e => setUrl(e.target.value)} />
          {source && <Link prefetch={false} className="btn btn-primary" href={source.href}>Preview Skill <Icon name="arrow-right" size={16} /></Link>}
        </div>
        <p role="status">{source ? source.repository : url.trim() ? "Use a GitHub folder link or a link ending in /SKILL.md." :
          "Review the source before adding it to Favorites. EasyPrompt keeps only the link."}</p>
      </section>
      <div className="skills-origin">
        <h2>Anthropic <span aria-live="polite">{matches.length}</span></h2>
        <a href="https://github.com/anthropics/skills" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a>
      </div>
      {partial && <p role="status">Some Skills couldn’t load from GitHub. <a href="/skills">Try again</a></p>}
      {!matches.length && skills.length > 0 && <p>No matching Skills. <button className="btn btn-ghost btn-sm" onClick={() => setQuery("")}>Clear search</button></p>}
      <div className="skills-grid">
        {matches.map(skill => {
          const href = "/skills/" + skill.key;
          return (
            <article key={skill.key}>
              <h3><Link href={href} prefetch={false}>{skill.title} <Icon name="arrow-right" size={18} /></Link></h3>
              <p>{skill.description}</p>
              <div className="skill-actions">
                <BookmarkButton target={{ kind: "skill", key: skill.key }} />
                <ShareSkill href={href} />
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

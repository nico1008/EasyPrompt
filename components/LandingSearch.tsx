"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/Icon";
import { skillEntry } from "@/lib/skills/discovery";
import { searchCatalog, type CatalogEntry } from "@/lib/browse/search";

export function LandingSearch({ entries }: { entries: CatalogEntry[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [skills, setSkills] = useState<CatalogEntry[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "partial" | "error">("idle");
  const catalog = [...entries, ...skills];
  const matches = query.trim() ? searchCatalog(catalog, query) : catalog;

  async function loadSkills() {
    if (status === "ready" || status === "loading") return;
    setStatus("loading");
    try {
      const response = await fetch("/api/skills", { cache: "no-store" });
      if (!response.ok) throw new Error("Skill index unavailable");
      const keys: string[] = await response.json();
      setSkills(keys.map(skillEntry));
      setStatus(response.headers.get("X-Skills-Partial") ? "partial" : "ready");
    } catch {
      setStatus("error");
    }
  }

  function showResults(index: number) {
    void loadSkills();
    setOpen(true);
    requestAnimationFrame(() => {
      const link = results.current?.querySelectorAll("a")[index];
      (link ?? input.current)?.focus();
    });
  }

  function navigate(event: KeyboardEvent<HTMLFormElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && open) {
      event.preventDefault();
      input.current?.focus();
      setOpen(false);
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const down = event.key === "ArrowDown";
    const links = Array.from(results.current?.querySelectorAll("a") ?? []);
    const current = links.findIndex((link) => event.target === link);
    if (current === -1) showResults(down ? 0 : matches.length - 1);
    else (links[current + (down ? 1 : -1)] ?? input.current)?.focus();
  }

  return (
    <form
      className="home-search"
      role="search"
      action="/templates"
      onSubmit={(event) => {
        event.preventDefault();
        showResults(0);
      }}
      onKeyDown={navigate}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="home-search-bar">
        <Icon name="search" size={22} />
        <input
          ref={input}
          name="q"
          aria-label="Search Templates, Prompts, Workflows and Skills"
          onFocus={loadSkills}
          placeholder="Search by task or topic"
          autoComplete="off"
          maxLength={120}
          enterKeyHint="search"
          value={query}
          onClick={() => setOpen(Boolean(query.trim()))}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(Boolean(event.target.value.trim()));
            results.current?.scrollTo(0, 0);
          }}
        />
        {query && (
          <button type="button" className="home-clear" aria-label="Clear search" onClick={() => {
            setQuery("");
            setOpen(false);
            input.current?.focus();
          }}>
            <Icon name="x" size={17} />
          </button>
        )}
        <button className="home-submit" aria-label="Search" aria-expanded={open} aria-controls="home-results">
          <span>Search</span><Icon name="arrow-right" size={19} />
        </button>
      </div>
      <div id="home-results" ref={results} className="home-results" hidden={!open}>
        <p role="status">
          {matches.length
            ? `${matches.length} ${matches.length === 1 ? "match" : "matches"} in the curated collection`
            : status === "loading" ? "Searching Skills…" : "No matches. Try a shorter search."}
          {status === "partial" && " Anthropic Skills are temporarily unavailable."}
          {status === "error" && " Skill search is temporarily unavailable."}
        </p>
        {open && !matches.length && status !== "loading" && (
          <Link href="/build/prompt" prefetch={false}>
            <Icon name="plus" size={18} /> Write a Prompt
          </Link>
        )}
        {open && matches.map((entry) => (
          <Link key={entry.href} href={entry.href} prefetch={false}>
            <Icon name={entry.icon} size={18} />
            <span>{entry.title}</span>
            <small>{entry.type}</small>
          </Link>
        ))}
      </div>
    </form>
  );
}

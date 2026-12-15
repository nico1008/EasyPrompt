"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CATEGORIES } from "@/data/templates";
import type { BrowseItem } from "@/lib/browse/types";
import { useCatalogUrlState } from "@/lib/browse/useCatalogUrlState";
import {
  defaults, discover, matchesFilter, readSelection,
  type CatalogKind, type Selection, type Filter, type Sort, type Source,
} from "@/lib/browse/discovery";
import { Icon, type GlyphName } from "../Icon";
import { CatalogMenu, CatalogMenuSection } from "./CatalogControls";

const descriptions = {
  Templates: "Fill in a few details to turn a reusable Template into your own Prompt.",
  Prompts: "Copy a ready-to-use Prompt or open it to make it your own.",
  Workflows: "Follow a step-by-step plan for tasks that take more than one Prompt.",
};
const sources: Record<Source, string> = { all: "All sources", official: "Official", community: "Community" };
const filters: Record<Filter, string> = {
  none: "All Templates", top: "Popular picks", small: "Under 5 inputs", fresh: "Latest additions",
};

function Choices<T extends string>({ label, icon, value, options, onChange, active = false }: {
  label: string;
  icon: GlyphName;
  value: T;
  options: Partial<Record<T, string>>;
  onChange: (choice: T) => void;
  active?: boolean;
}) {
  return (
    <CatalogMenu label={label} icon={icon} valueLabel={value === "none" || value === "all" ? undefined : options[value]} active={active}>
      <CatalogMenuSection>
        {(Object.keys(options) as T[]).map((key) => (
          <button key={key} type="button" role="menuitemradio" aria-checked={key === value} onClick={() => onChange(key)}>
            {options[key]}
            {key === value && <Icon name="check" size={16} />}
          </button>
        ))}
      </CatalogMenuSection>
    </CatalogMenu>
  );
}

export function CatalogBrowser<T extends BrowseItem>({ kind, items, children, affinity, onRetry }: {
  kind: CatalogKind;
  items: T[];
  children: (item: T) => ReactNode;
  affinity?: Map<string, number>;
  onRetry?: () => void;
}) {
  const [selection, setSelection] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [mac, setMac] = useState(false);
  const selectedCategory = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { q, source, category, sort, filter } = selection;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSelection(readSelection(params, kind, CATEGORIES.map((c) => c.id)));
    setReady(true);
    setMac(/mac|iphone|ipad/i.test(navigator.userAgent));
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !document.querySelector("dialog[open]")) {
        event.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [kind]);
  useEffect(() => {
    const button = selectedCategory.current;
    const bar = button?.parentElement;
    if (button && bar && bar.scrollWidth > bar.clientWidth) {
      bar.scrollLeft = button.offsetLeft - bar.offsetLeft - 16;
    }
  }, [category]);
  useCatalogUrlState({ ready, values: selection, defaults });
  const { results, counts } = useMemo(() => discover(items, selection, affinity), [items, selection, affinity]);
  const categories = [{ id: "all", label: "All" }, ...CATEGORIES.filter((c) =>
    c.id === category || items.some((item) => item.category === c.id)
  )];
  const sorts: Partial<Record<Sort, string>> = { popular: "Popular", new: "Curated first", az: "A–Z" };
  if (affinity?.size || sort === "foryou") sorts.foryou = "For you";
  const availableFilters: Partial<typeof filters> = { ...filters };
  if (filter !== "small" && !items.some((item) => matchesFilter(item, "small"))) {
    delete availableFilters.small;
  }
  const filtered = Boolean(q || category !== "all" || source !== "all" || filter !== "none");
  const failed = onRetry && source !== "official";
  const update = (patch: Partial<Selection>) => setSelection((prev) => ({ ...prev, ...patch }));
  function clear() {
    setSelection({ ...defaults, sort });
    input.current?.focus();
  }

  return (
    <main className="picker-page" data-kind={kind}>
      <header className="catalog-banner">
        <div className="catalog-width">
          <div>
            <h1>{kind}</h1>
            <p>{descriptions[kind]}</p>
          </div>
          <picture className="catalog-diagram">
            <source media="(max-width: 760px)" srcSet={`/art/${kind.toLowerCase()}-compact.png`} />
            <img src={`/art/${kind.toLowerCase()}.png`} width="960" height="360" alt="" fetchPriority="high" />
          </picture>
        </div>
      </header>
      <div className="catalog-width catalog-body">
        <div className="catalog-toolbar">
          <div className="catalog-search" role="search">
            <Icon name="search" size={20} />
            <input ref={input} value={q} aria-label={"Search " + kind} placeholder={"Search " + kind + "…"}
              onChange={(event) => update({ q: event.target.value })}
              onKeyDown={(event) => { if (event.key === "Escape") update({ q: "" }); }} />
            {q ? (
              <button type="button" aria-label="Clear search" onClick={() => { update({ q: "" }); input.current?.focus(); }}>
                <Icon name="x" size={18} />
              </button>
            ) : <kbd>{mac ? "⌘ K" : "Ctrl K"}</kbd>}
          </div>
          <div className="catalog-controls">
            <Choices<Source> label="Source" icon="users" options={sources} value={source} active={source !== "all"}
              onChange={(value) => update({ source: value, filter: value === "community" ? "none" : filter })} />
            {kind === "Templates" && source !== "community" && (
              <Choices<Filter> label="Filters" icon="sliders" options={availableFilters} value={filter}
                active={filter !== "none"} onChange={(value) => update({ filter: value })} />
            )}
            <Choices<Sort> label="Sort" icon="sort" options={sorts} value={sort} onChange={(value) => update({ sort: value })} />
          </div>
        </div>
        <div className="catalog-categories" role="group" aria-label="Category">
          {categories.map((c) => (
            <button type="button" ref={category === c.id ? selectedCategory : undefined} key={c.id} aria-pressed={category === c.id} onClick={() => update({ category: c.id })}>
              {c.label} <span>{counts.get(c.id) ?? 0}</span>
            </button>
          ))}
        </div>
        <div className={filtered ? "catalog-status" : "sr-only"}>
          <span role="status">{results.length} {results.length === 1 ? kind.slice(0, -1) : kind}</span>
          {filtered && <button type="button" onClick={clear}>Clear filters <Icon name="x" size={14} /></button>}
        </div>
        {failed && (
          <div className="catalog-empty" role="alert">
            Could not refresh community {kind}. <button type="button" onClick={onRetry}>Retry</button>
          </div>
        )}
        {results.length ? (
          <div className="catalog-grid">{results.map(children)}</div>
        ) : !failed && (
          <div className="catalog-empty">
            <Icon name="search" size={26} />
            <h2>{source === "community" && !items.some((i) => i.origin === "community")
              ? "No community " + kind + " yet" : "No matching " + kind}</h2>
            <button type="button" onClick={clear}>Show all {kind}</button>
          </div>
        )}
      </div>
    </main>
  );
}

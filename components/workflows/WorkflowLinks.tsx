"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { EXAMPLE_PROMPTS } from "@/data/prompts";
import { TEMPLATES, displayTitle } from "@/data/templates";
import type { WorkflowLink } from "@/lib/userWorkflows/schema";

const kinds = {
  catalog_template: "Catalog Template",
  catalog_prompt: "Catalog Prompt",
  user_template: "Community Template",
  user_prompt: "Community Prompt",
};

const catalog = {
  catalog_template: TEMPLATES.map(item => ({ key: item.slug, title: displayTitle(item) })),
  catalog_prompt: EXAMPLE_PROMPTS.map(item => ({ key: item.slug, title: item.title })),
};

export function WorkflowLinks({ links, onChange }: { links: WorkflowLink[]; onChange: (links: WorkflowLink[]) => void }) {
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<WorkflowLink["kind"]>("catalog_template");
  const [key, setKey] = useState("");
  const [title, setTitle] = useState("");
  const items = kind === "catalog_template" || kind === "catalog_prompt" ? catalog[kind] : null;
  const duplicate = links.some(link => link.key === key.trim() && link.kind === kind);
  const validKey = items ? items.some(item => item.key === key) : /^[a-zA-Z0-9_-]+$/.test(key.trim());

  function reset() {
    setKey("");
    setTitle("");
  }

  return (
    <div className="we-resource-group">
      <div className="we-resource-head">
        <div><Icon name="book" size={16} /><strong>Templates & Prompts</strong></div>
        {links.length < 12 && <button type="button" aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <Icon name={adding ? "x" : "plus"} size={14} />{adding ? "Cancel" : "Link content"}
        </button>}
      </div>
      {links.map((link, index) => (
        <div className="we-linked" key={index}>
          <label className="we-field"><span>{kinds[link.kind]} · {link.key}</span>
            <input className="input" value={link.titleSnapshot} maxLength={120}
              aria-label={`Display title for ${link.key}`}
              onChange={event => onChange(links.map((item, i) => i === index ? { ...link, titleSnapshot: event.target.value } : item))}
              onBlur={() => {
                if (!link.titleSnapshot.trim()) onChange(links.map((item, i) => i === index ? { ...link, titleSnapshot: link.key } : item));
              }} />
          </label>
          <button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove link to ${link.key}`}
            onClick={() => onChange(links.filter((_, i) => i !== index))}><Icon name="x" size={15} /></button>
        </div>
      ))}
      {adding && (
        <div className="we-picker">
          <label className="we-field"><span>Source</span>
            <select className="select" value={kind} onChange={event => {
              setKind(event.target.value as WorkflowLink["kind"]);
              reset();
            }}>{Object.entries(kinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
          </label>
          {items ? (
            <label className="we-field"><span>Choose by title</span>
              <select className="select" value={key} onChange={event => {
                setKey(event.target.value);
                setTitle(items.find(item => item.key === event.target.value)?.title ?? "");
              }}>
                <option value="">Select an item…</option>
                {items.map(item => <option key={item.key} value={item.key}>{item.title}</option>)}
              </select>
            </label>
          ) : (
            <>
              <label className="we-field"><span>Public slug</span>
                <input className="input" placeholder="Last part of the public URL" maxLength={120} value={key} onChange={event => setKey(event.target.value)} />
              </label>
              <label className="we-field"><span>Display title</span>
                <input className="input" maxLength={120} value={title} onChange={event => setTitle(event.target.value)} />
              </label>
            </>
          )}
          <button className="btn btn-ghost btn-sm" type="button" disabled={!validKey || !title.trim() || duplicate}
            onClick={() => {
              onChange([...links, { kind, key: key.trim(), titleSnapshot: title.trim() }]);
              setAdding(false);
              reset();
            }}>{duplicate ? "Already linked" : "Add link"}</button>
        </div>
      )}
    </div>
  );
}

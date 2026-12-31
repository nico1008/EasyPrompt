"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { skillFromLink } from "@/lib/skills/source";

const example = "https://github.com/anthropics/skills/tree/main/skills/frontend-design";

export function ImportForm({ initialUrl, children }: { initialUrl: string; children: ReactNode }) {
  const [value, setValue] = useState(initialUrl);
  const [attempted, setAttempted] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const source = skillFromLink(value);
  const showError = attempted && !source;
  const current = source?.github === initialUrl;

  return (
    <>
      <form className="skill-import-form" noValidate onSubmit={event => {
        event.preventDefault();
        setAttempted(true);
        if (!source) return;
        startTransition(() => {
          if (current) router.refresh();
          else router.push("/build/skill?source=" + encodeURIComponent(source.key), { scroll: false });
        });
      }}>
        <label htmlFor="github-link">GitHub folder or SKILL.md link</label>
        <div>
          <input className="input" id="github-link" type="url" spellCheck={false} autoComplete="off" readOnly={pending}
            placeholder="https://github.com/…" required maxLength={512} value={value}
            aria-invalid={showError} aria-describedby="import-hint"
            onChange={event => { setAttempted(false); setValue(event.target.value); }} />
          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Checking GitHub…" : current ? "Refresh preview" : "Preview Skill"}
            <Icon name="arrow-right" size={16} />
          </button>
        </div>
        <div className="import-hint" id="import-hint">
          {showError ? <span role="alert">Use a public GitHub folder or SKILL.md link, including the branch.</span> :
            <span>Include the branch name.</span>}
          <button type="button" disabled={pending} onClick={() => { setValue(example); setAttempted(false); }}>Use example</button>
        </div>
      </form>
      <div aria-live="polite" aria-busy={pending}>{current && children}</div>
    </>
  );
}

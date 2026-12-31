"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { copyText } from "@/lib/clipboard";

export function ShareSkill({ href }: { href: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function share() {
    const link = window.location.origin + href;
    const ok = await copyText(link);
    setCopied(ok);
    setManual(ok ? "" : link);
  }

  return (
    <>
      <button className="btn btn-ghost btn-sm" type="button" onClick={share} aria-live="polite">
        <Icon name={copied ? "check" : "share"} size={15} />
        {copied ? "Copied" : "Copy link"}
      </button>
      {manual && <input aria-label="Skill link" className="input" value={manual} readOnly autoFocus onFocus={e => e.target.select()} />}
    </>
  );
}

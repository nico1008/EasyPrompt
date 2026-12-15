"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { copyText } from "@/lib/clipboard";

export function ShareProfileButton({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function onShare() {
    const link = window.location.origin + "/" + username;
    const ok = await copyText(link);
    setCopied(ok);
    setManual(ok ? "" : link);
  }

  return (
    <>
      <button type="button" className="btn btn-sm btn-ghost" onClick={onShare} aria-live="polite">
        <Icon name={copied ? "check" : "copy"} size={16} />
        {copied ? "Link copied" : "Copy profile link"}
      </button>
      {manual && (
        <label className="creator-copy">Copy this link manually
          <input className="input" readOnly value={manual} autoFocus onFocus={event => event.target.select()} />
        </label>
      )}
    </>
  );
}

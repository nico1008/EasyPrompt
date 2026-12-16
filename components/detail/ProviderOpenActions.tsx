"use client";

import { useEffect, useId, useRef, useState } from "react";
import { copyText } from "@/lib/clipboard";
import type { MetricTarget } from "@/lib/metrics/schema";
import { trackUse } from "@/lib/metrics/track";
import { Icon } from "@/components/Icon";

const providers = [
  { id: "chatgpt", name: "ChatGPT", url: "https://chatgpt.com/" },
  { id: "claude", name: "Claude", url: "https://claude.ai/new" },
  { id: "gemini", name: "Gemini", url: "https://gemini.google.com/app" },
] as const;

type Provider = typeof providers[number];

export function ProviderOpenActions({
  text,
  metricTarget,
  compact = false,
  disabled = false,
  menu = false,
}: {
  text: string;
  metricTarget?: MetricTarget;
  compact?: boolean;
  disabled?: boolean;
  menu?: boolean;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const manual = useRef<HTMLTextAreaElement>(null);
  const [provider, setProvider] = useState<Provider | null>(null);
  const [status, setStatus] = useState<"copying" | "copied" | "manual">("copying");
  const attempt = useRef(0);

  useEffect(() => {
    if (!provider) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    if (status === "manual") {
      manual.current?.focus();
      manual.current?.select();
    }
  }, [provider, status]);

  async function prepare(destination: Provider) {
    const id = ++attempt.current;
    setProvider(destination);
    setStatus("copying");
    const copied = await copyText(text);
    if (id === attempt.current) setStatus(copied ? "copied" : "manual");
  }

  return (
    <div className={menu ? "provider-menu" : `provider-open-actions${compact ? " is-compact" : ""}`}
      role={menu ? "none" : "group"} aria-label={menu ? undefined : "Use with an AI tool"}>
      {providers.map((item) => (
        <button
          key={item.id}
          type="button"
          role={menu ? "menuitem" : undefined}
          className={menu ? "pb-menu-item" : `provider-open provider-open-${item.id}`}
          onClick={() => void prepare(item)}
          disabled={disabled || !text.trim()}
          aria-haspopup="dialog"
          aria-label={`Copy for ${item.name}`}
          title={`Copy for ${item.name}`}
        >
          <img className="provider-mark" src={`/brand/providers/${item.id}.webp`} alt="" />
          {menu && `Copy for ${item.name}`}
        </button>
      ))}
      {provider && (
        <dialog
          className="provider-transfer" ref={dialog} aria-labelledby={titleId}
          onClose={() => { attempt.current++; setProvider(null); }}
          onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }}
        >
          <div className="provider-transfer-head">
            <img className="provider-mark" src={`/brand/providers/${provider.id}.webp`} alt="" />
            <h2 id={titleId}>Use with {provider.name}</h2>
            <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}>
              <Icon name="x" size={18} />
            </button>
          </div>
          <p role="status">
            {status === "copying" && "Copying to your clipboard…"}
            {status === "copied" && `Copied. Paste into ${provider.name} and review the details before sending.`}
            {status === "manual" && "Your browser blocked copying. Copy the selected text manually, then paste it in the new tab."}
          </p>
          {status === "manual" && (
            <textarea readOnly ref={manual} aria-label="Text to copy" value={text} onFocus={event => event.currentTarget.select()} />
          )}
          {status !== "copying" && (
            <a className="btn btn-primary" href={provider.url} target="_blank" rel="noopener noreferrer"
              onClick={() => {
                if (metricTarget) trackUse(metricTarget, `open_${provider.id}`);
                dialog.current?.close();
              }}>
              Open {provider.name} <Icon name="arrow-right" size={16} />
            </a>
          )}
        </dialog>
      )}
    </div>
  );
}

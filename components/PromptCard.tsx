"use client";

import { CatalogCard } from "./catalog/CatalogCard";
import { useCallback, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { Icon } from "./Icon";
import { UsesBadge } from "./UsesBadge";
import { copyText } from "@/lib/clipboard";
import { trackUse } from "@/lib/metrics/track";
import { useImpression } from "@/lib/metrics/useImpression";
import { fetchCommunityPromptBody } from "@/lib/community/client";
import type { BrowsePromptItem } from "@/lib/browse/types";

export function PromptCard({ item, uses }: { item: BrowsePromptItem; uses?: number }) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const bodyRef = useRef<string | null>(item.body);
  const ref = useImpression<HTMLElement>({ kind: item.metricKind, key: item.slug });

  const copy = useCallback(
    async (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (busy) return;
      setFailed(false);
      let body = bodyRef.current;
      if (body == null) {
        setBusy(true);
        body = await fetchCommunityPromptBody(item.slug);
        if (body) bodyRef.current = body;
        setBusy(false);
      }
      if (!body) {
        setFailed(true);
        return;
      }
      if (await copyText(body)) {
        trackUse({ kind: item.metricKind, key: item.slug }, "copy");
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      } else {
        setFailed(true);
      }
    },
    [busy, item.slug, item.metricKind]
  );

  return (
    <CatalogCard item={item} impression={ref} meta={
      <>
        <span className="catalog-md"><Icon name="code" size={14} /> .md</span>
        <UsesBadge target={{ kind: item.metricKind, key: item.slug }} count={uses} managed />
      </>
    }>
      <button
        type="button"
        className="catalog-copy"
        onClick={copy}
        disabled={busy}
        aria-live="polite"
        aria-label={failed ? "Retry copying " + item.title : copied ? "Copied " + item.title : "Copy " + item.title}
      >
        <Icon name={copied ? "check" : "copy"} size={16} />
        {copied ? "Copied" : busy ? "Loading" : failed ? "Retry" : "Copy"}
      </button>
    </CatalogCard>
  );
}

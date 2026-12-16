"use client";

/* Public detail view for a community Prompt (/prompts/<share_slug>). */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { CodeWell } from "@/components/CodeWell";
import { Icon } from "@/components/Icon";
import { Toast } from "@/components/Toast";
import { UsesBadge } from "@/components/UsesBadge";
import { CreatorChip } from "@/components/CreatorChip";
import { BookmarkButton } from "@/components/BookmarkButton";
import { DetailActions } from "@/components/detail/DetailActions";
import { keepWorkflow } from "@/lib/workflows/links";
import type { WorkflowReturnContext } from "@/lib/workflows/context";
import { WorkflowContextBar } from "@/components/WorkflowContextBar";
import { DetailShell } from "@/components/detail/DetailShell";
import { ProviderOpenActions } from "@/components/detail/ProviderOpenActions";
import { copyText } from "@/lib/clipboard";
import { segmentMarkdown } from "@/lib/buildPrompt";
import { trackUse, trackView } from "@/lib/metrics/track";
import { displayTitle, getTemplate } from "@/data/templates";
import type { CommunityAuthor } from "@/lib/community/map";

export function CommunityPrompt({
  slug,
  name,
  text,
  sourceSlug,
  author,
  remixSlot,
  workflowContext,
}: {
  slug: string;
  name: string;
  text: string;
  sourceSlug: string | null;
  author: CommunityAuthor | null;
  remixSlot?: ReactNode;
  workflowContext?: WorkflowReturnContext | null;
}) {
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const segments = useMemo(() => segmentMarkdown(text), [text]);
  const tokens = Math.max(1, Math.ceil(text.length / 4));
  const kb = (new TextEncoder().encode(text).length / 1024).toFixed(1);
  const target = useMemo(() => ({ kind: "user_prompt" as const, key: slug }), [slug]);

  useEffect(() => {
    trackView(target);
  }, [target]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  }, []);

  const copy = useCallback(async () => {
    if (await copyText(text)) {
      trackUse(target, "copy");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
      flash("Prompt copied to clipboard");
    } else {
      flash("Copy failed. Select the Prompt text and copy it manually.");
    }
  }, [text, target, flash]);

  const source = sourceSlug ? getTemplate(sourceSlug) : undefined;
  const fileName = `${(name || "prompt").replace(/\s+/g, "-").toLowerCase()}.md`;

  return (
    <>
      <Toast show={Boolean(toast)} message={toast ?? ""} />

      <DetailShell
        context={workflowContext ? <WorkflowContextBar context={workflowContext} /> : undefined}
        breadcrumbItems={[
          { href: "/prompts", label: "Prompts" },
          { label: name || "Untitled prompt" },
        ]}
        creator={author ? <CreatorChip creator={{ kind: "community", author }} /> : null}
        badge="Community prompt"
        title={name || "Untitled prompt"}
        metadata={
          <>
            {source && (
              <span className="pd-source">
                Created from <Link href={keepWorkflow(`/templates/${source.slug}`, workflowContext)}>{displayTitle(source)}</Link>
              </span>
            )}
            <UsesBadge target={target} />
          </>
        }
        side={<BookmarkButton target={{ kind: "user_prompt", key: slug }} />}
        preview={<CodeWell title={fileName} segments={segments} tokens={tokens} kb={kb} />}
        actionsPlacement="before-preview"
        actions={
          <DetailActions
            primary={
              <button className="btn btn-primary" onClick={() => void copy()}>
                <Icon name={copied ? "check" : "copy"} size={15} />{" "}
                {copied ? "Copied" : "Copy prompt"}
              </button>
            }
            secondary={remixSlot}
            providers={<ProviderOpenActions text={text} metricTarget={target} />}
          />
        }
      />
    </>
  );
}

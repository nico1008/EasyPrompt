"use client";

/* Canonical owner view for a saved Prompt (My Library → Open). Ownership only
 * adds the edit action; the reading experience matches public Prompt details. */

import { useCallback, useState } from "react";
import Link from "next/link";
import { CodeWell } from "@/components/CodeWell";
import { Icon } from "@/components/Icon";
import { Toast } from "@/components/Toast";
import { DetailActions } from "@/components/detail/DetailActions";
import { WorkflowContextBar } from "@/components/WorkflowContextBar";
import { keepWorkflow } from "@/lib/workflows/links";
import type { WorkflowReturnContext } from "@/lib/workflows/context";
import { DetailShell } from "@/components/detail/DetailShell";
import { ProviderOpenActions } from "@/components/detail/ProviderOpenActions";
import { copyText } from "@/lib/clipboard";
import type { Segment } from "@/lib/buildPrompt";

export function SavedPromptView({
  name,
  segments,
  tokens,
  kb,
  text,
  editHref,
  editLabel,
  source,
  workflowContext,
}: {
  name: string;
  segments: Segment[];
  tokens: number;
  kb: string;
  text: string;
  editHref: string;
  editLabel: "Edit Prompt" | "Edit answers";
  workflowContext?: WorkflowReturnContext | null;
  source?: { label: string; href?: string };
}) {
  const [toast, setToast] = useState("");
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    if (await copyText(text)) {
      setToast("Prompt copied to clipboard");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } else {
      setToast("Copy failed. Select the Prompt text and copy it manually.");
    }
    window.setTimeout(() => setToast(""), 3000);
  }, [text]);

  const fileName = `${(name || "prompt").replace(/\s+/g, "-").toLowerCase()}.md`;

  return (
    <>
      <Toast show={Boolean(toast)} message={toast} />
      <DetailShell
        context={workflowContext ? <WorkflowContextBar context={workflowContext} /> : undefined}
        breadcrumbItems={[
          { href: "/my", label: "My Library" },
          { label: name || "Untitled Prompt" },
        ]}
        badge="Prompt"
        title={name || "Untitled Prompt"}
        metadata={
          source ? (
            <span className="pd-source">
              Created from {source.href ? <Link href={keepWorkflow(source.href, workflowContext)}>{source.label}</Link> : <span>{source.label} · Source Template unavailable</span>}
            </span>
          ) : undefined
        }
        preview={<CodeWell title={fileName} segments={segments} tokens={tokens} kb={kb} />}
        actionsPlacement="before-preview"
        actions={
          <DetailActions
            primary={
              <button className="btn btn-primary" onClick={() => void copy()} disabled={!text}>
                <Icon name={copied ? "check" : "copy"} size={15} />{" "}
                {copied ? "Copied" : "Copy Prompt"}
              </button>
            }
            secondary={
              <Link className="btn btn-ink" href={editHref}>
                <Icon name={editLabel === "Edit answers" ? "list" : "wrench"} size={15} />
                {editLabel}
              </Link>
            }
            providers={<ProviderOpenActions text={text} disabled={!text} />}
          />
        }
      />
    </>
  );
}

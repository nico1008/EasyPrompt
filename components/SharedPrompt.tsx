"use client";

/* Read-only renderer for a publicly shared prompt (/s/p/<slug>). */

import { useCallback, useState } from "react";
import Link from "next/link";
import "./SharedPrompt.css";
import { CodeWell } from "@/components/CodeWell";
import { Icon } from "@/components/Icon";
import { Toast } from "@/components/Toast";
import { DetailActions } from "@/components/detail/DetailActions";
import { DetailShell } from "@/components/detail/DetailShell";
import { ProviderOpenActions } from "@/components/detail/ProviderOpenActions";
import { copyText } from "@/lib/clipboard";
import type { Segment } from "@/lib/buildPrompt";

export function SharedPrompt({
  name,
  segments,
  tokens,
  kb,
  text,
}: {
  name: string;
  segments: Segment[];
  tokens: number;
  kb: string;
  text: string;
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
        breadcrumbItems={[{ label: name || "Untitled prompt" }]}
        badge="Shared prompt"
        title={name || "Untitled prompt"}
        description="A read-only prompt shared from EasyPrompt."
        preview={<CodeWell title={fileName} segments={segments} tokens={tokens} kb={kb} />}
        actionsPlacement="before-preview"
        actions={
          <DetailActions
            primary={
              <button className="btn btn-primary" onClick={() => void copy()} disabled={!text}>
                <Icon name={copied ? "check" : "copy"} size={15} />{" "}
                {copied ? "Copied" : "Copy prompt"}
              </button>
            }
            providers={<ProviderOpenActions text={text} />}
          />
        }
        footer={
          <div className="share-cta panel">
            <div>
              <h2>Build your own prompt</h2>
              <p>Compose a prompt block by block and share it like this.</p>
            </div>
            <Link className="btn btn-ink" href="/build">
              Open the builder
            </Link>
          </div>
        }
      />
    </>
  );
}

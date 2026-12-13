"use client";

/* Seeds the markdown Prompt editor for /build/prompt. Reads `?from=<exampleSlug>`
 * to start from a curated example Prompt (the "Customize → edit a copy" path);
 * otherwise starts blank. The seed source keys the local draft so a blank prompt
 * and a "from example" prompt don't clobber each other. */

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getExamplePrompt } from "@/data/prompts";
import { PromptEditor } from "@/components/builder/PromptEditor";
import { PageLoading } from "@/components/PageLoading";
import { consumeEditAsPromptDraft, type EditAsPromptDraft } from "@/lib/templates/editAsPrompt";

export function NewPromptClient() {
  const params = useSearchParams();
  const from = params.get("from");
  const templateKey = params.get("templateDraft");
  if (templateKey && /^(curated|user):[a-zA-Z0-9_-]{1,150}$/.test(templateKey)) {
    return <GeneratedPromptEditor key={templateKey} templateKey={templateKey} />;
  }
  const example = from && getExamplePrompt(from);
  if (!example) return <PromptEditor key="new" />;
  const draftId = `new-from-${from}`;
  return <PromptEditor key={draftId} draftId={draftId} initialName={`${example.title} (my version)`} initialBody={example.body} />;
}

function GeneratedPromptEditor({ templateKey }: { templateKey: string }) {
  const [seed, setSeed] = useState<EditAsPromptDraft | null>();
  const consumed = useRef(false);
  useEffect(() => {
    if (consumed.current) return;
    consumed.current = true;
    setSeed(consumeEditAsPromptDraft(templateKey));
  }, [templateKey]);

  // Don't mount the unrelated blank editor while reading the one-time handoff.
  if (seed === undefined) return <PageLoading label="Loading Prompt editor" />;
  return (
    <PromptEditor
      draftId={`template-${templateKey}`}
      initialName={seed?.name}
      initialBody={seed?.body}
      initialProvenance={seed?.provenance}
    />
  );
}

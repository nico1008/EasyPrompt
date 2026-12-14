"use client";

/* Single-pane Markdown Prompt editor. One styled .md surface: a transparent
 * <textarea> stacked over a syntax-highlighted <pre> mirror with identical
 * metrics, so headings/lists/code/bold color live AS YOU TYPE and the caret never
 * drifts (the highlighted-textarea technique — react-simple-code-editor pattern,
 * hand-rolled, no dep). The editor grows with content and the page scrolls.
 * Actions sit directly below the markdown surface, matching published Prompt
 * detail pages. Anon-safe (local draft + Copy/Open-in logged out; Save prompts
 * sign-in). Reused by /build/prompt (new) and /my/prompts/[id] (manual). */

import Link from "next/link";
import { buildDraftKey, starterHref } from "@/lib/drafts/build";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync, useFormStatus } from "react-dom";
import { Icon } from "@/components/Icon";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AuthGatedButton, currentAuthNext } from "@/components/AuthGatedButton";
import { DetailActions } from "@/components/detail/DetailActions";
import {
  ProviderOpenActions,
  type ProviderOpenLinks,
} from "@/components/detail/ProviderOpenActions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useSupabaseAccountState } from "@/lib/supabase/useUser";
import { copyText } from "@/lib/clipboard";
import { openInUrl } from "@/lib/buildPrompt";
import { MarkdownEditorSurface } from "@/components/builder/MarkdownEditorSurface";
import { BuilderTitleField } from "@/components/builder/BuilderTitleField";
import { useLocalDraft, type DraftStatus } from "@/lib/drafts/useLocalDraft";
import {
  createManualPromptAction,
  updateManualPromptAction,
  type SaveState,
} from "@/lib/savedPrompts/actions";
import "./PromptEditor.css";
import { promptProvenanceSchema, type PromptTemplateProvenance } from "@/lib/templates/provenance";

const EMPTY: SaveState = {};

function promptSnapshot(name: string, body: string): string {
  return JSON.stringify({ name: name.trim() || "Untitled prompt", body });
}

function SaveSubmit({ saved, disabled }: { saved: boolean; disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-ghost btn-sm" type="submit" disabled={pending || saved || disabled}>
      {pending ? "Saving…" : saved ? "Saved" : "Save"}
    </button>
  );
}

export function PromptEditor({
  draftId = "new",
  initialName = "",
  initialBody = "",
  initialProvenance,
  savedPromptId,
}: {
  draftId?: string;
  initialName?: string;
  initialBody?: string;
  initialProvenance?: PromptTemplateProvenance;
  savedPromptId?: string;
}) {
  const editing = Boolean(savedPromptId);
  const router = useRouter();

  const [name, setName] = useState(initialName);
  const [body, setBody] = useState(initialBody);
  const [provenance, setProvenance] = useState(initialProvenance);
  const [draftStatus, setDraftStatus] = useState<DraftStatus>();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const editor = useRef<HTMLTextAreaElement>(null);
  const copied = copyState === "copied";
  const { account } = useSupabaseAccountState();
  const currentSnapshot = useMemo(() => promptSnapshot(name, body), [body, name]);
  const currentSnapshotRef = useRef(currentSnapshot);
  const submittedSnapshotRef = useRef<string | null>(null);
  const handledStateRef = useRef<SaveState | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(() =>
    editing ? promptSnapshot(initialName, initialBody) : null
  );
  currentSnapshotRef.current = currentSnapshot;
  const saved = editing && savedSnapshot === currentSnapshot;
  const stateIsCurrent = submittedSnapshotRef.current === currentSnapshot;

  const [state, formAction] = useActionState(
    editing ? updateManualPromptAction : createManualPromptAction,
    EMPTY
  );

  // Local draft autosave (new prompts only — a saved row wins when editing).
  const draft = useMemo(() => ({ name, body, provenance }), [name, body, provenance]);
  const { clear, persistNow } = useLocalDraft({
    key: buildDraftKey("prompt", draftId),
    enabled: !editing,
    value: draft,
    restore: !initialBody || draftId.startsWith("new-from-"),
    flushOnExit: true,
    onStatus: setDraftStatus,
    hasContent: Boolean(name.trim() || body.trim()),
    serialize: (v) => {
      const s = JSON.stringify(v);
      return s.length > 24_000 ? null : s;
    },
    parse: (raw) => {
      if (!raw) return null;
      try {
        const v = JSON.parse(raw);
        if (v && typeof v.body === "string") {
          const source = promptProvenanceSchema.safeParse(v.provenance);
          return {
            name: String(v.name ?? ""),
            body: v.body,
            provenance: source.success && draftId === `template-${source.data.template_key}` ? source.data : undefined,
          };
        }
      } catch {
        /* ignore */
      }
      return null;
    },
    onRestore: (v) => {
      setName(v.name);
      setBody(v.body);
      setProvenance(v.provenance);
    },
  });

  // On a successful save: clear the draft, then route (create) or record the
  // saved snapshot (edit).
  useEffect(() => {
    if (!state.ok || handledStateRef.current === state) return;
    handledStateRef.current = state;
    if (!editing) clear();
    if (!editing && state.savedId) {
      router.push(`/my/prompts/${state.savedId}`);
    } else {
      setSavedSnapshot(submittedSnapshotRef.current ?? currentSnapshotRef.current);
    }
  }, [state, editing, clear, router]);

  const tokens = Math.ceil(body.length / 4);
  const kb = (new TextEncoder().encode(body).length / 1024).toFixed(1);
  const hasBody = body.trim().length > 0;

  const copy = useCallback(async () => {
    setCopyState(await copyText(body) ? "copied" : "failed");
    window.setTimeout(() => setCopyState("idle"), 2200);
  }, [body]);

  function insertSection(heading: string) {
    const field = editor.current;
    if (!field) return;
    const index = field.selectionStart;
    const before = body.slice(0, index);
    const after = body.slice(index);
    const prefix = before + (before && !before.endsWith("\n") ? "\n\n" : "") + "# " + heading + "\n";
    flushSync(() => setBody(prefix + after));
    field.focus();
    field.setSelectionRange(prefix.length, prefix.length);
  }

  const fileName = `${(name || "untitled").replace(/\s+/g, "-").toLowerCase()}.md`;
  const providerLinks: ProviderOpenLinks = {
    chatgpt: { href: openInUrl("chatgpt", body) },
    claude: { href: openInUrl("claude", body) },
    gemini: { href: openInUrl("gemini", body) },
  };
  const saveControl = account ? (
    <form
      action={formAction}
      className="pe-save-form"
      onSubmit={(e) => {
        if (saved) {
          e.preventDefault();
          return;
        }
        submittedSnapshotRef.current = currentSnapshot;
      }}
    >
      <input type="hidden" name="name" value={name || "Untitled prompt"} />
      <input type="hidden" name="body" value={body} />
      {provenance && <input type="hidden" name="provenance" value={JSON.stringify(provenance)} />}
      {editing && <input type="hidden" name="id" value={savedPromptId} />}
      <SaveSubmit saved={saved} disabled={!hasBody} />
    </form>
  ) : isSupabaseConfigured() ? (
    <AuthGatedButton
      className="btn btn-ghost btn-sm"
      disabled={!hasBody}
      next={() => currentAuthNext("/build/prompt")}
      prompt={{
        title: "Save this Prompt",
        body: "Log in to keep this Prompt in My Library.",
      }}
      onBeforeAuthNavigate={persistNow}
    >
      Save
    </AuthGatedButton>
  ) : null;

  return (
    <main className="prompt-editor">
      <h1 className="sr-only">Prompt editor</h1>

      <div className="pe-wrap">
        <div className="pe-nav">
          <Breadcrumbs
            items={[
              { href: editing ? "/my" : "/build", label: editing ? "My Library" : "Build" },
              { label: editing ? name || "Untitled Prompt" : "Prompt editor" },
            ]}
          />
        </div>

        <div className="pe-top">
          <BuilderTitleField
            kind="prompt"
            value={name}
            onValueChange={setName}
            placeholder="Untitled Prompt"
            className="pe-title-editor"
          />
          {!editing && draftStatus === "saved" && (name.trim() || hasBody) && (
            <small role="status">Draft in this browser</small>
          )}
        </div>

        <div className="pe-tools" role="group" aria-label="Insert a Markdown section">
          <span>Insert section</span>
          {["Role", "Task", "Context", "Output"].map(label => (
            <button type="button" key={label} onClick={() => insertSection(label)}>
              <Icon name="plus" size={13} />{label}
            </button>
          ))}
        </div>
        <MarkdownEditorSurface
          inputRef={editor}
          value={body}
          onChange={setBody}
          fileName={fileName}
          tokens={tokens}
          kb={kb}
          placeholder="What should the AI do? Write here or insert a section above."
        />

        {copyState === "failed" && <p className="pe-err" role="alert">Clipboard unavailable. Select the text and copy it manually.</p>}
        <DetailActions
          primary={
            <button
              className="btn btn-primary btn-sm"
              aria-live="polite"
              onClick={() => void copy()}
              disabled={!hasBody}
            >
              <Icon name={copied ? "check" : "copy"} size={14} /> {copied ? "Copied" : "Copy"}
            </button>
          }
          secondary={saveControl}
          providers={<ProviderOpenActions links={providerLinks} disabled={!hasBody} />}
        />

        {(draftStatus === "unavailable" || draftStatus === "too-big") && (
          <p className="pe-err" role="alert">
            {draftStatus === "too-big" ? "This Prompt is too long to autosave." : "Browser storage is unavailable."} Copy your Prompt before leaving.
          </p>
        )}
        {stateIsCurrent && state.error && (
          <p className="pe-err" role="alert">
            {state.error}
          </p>
        )}

        {!editing && draftId === "new" && !hasBody && (
          <Link className="pe-example" href={starterHref("prompt")}>
            Try a bug report example <Icon name="arrow-right" size={14} />
          </Link>
        )}
      </div>
    </main>
  );
}

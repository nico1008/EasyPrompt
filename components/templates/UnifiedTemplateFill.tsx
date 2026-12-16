"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookmarkButton } from "@/components/BookmarkButton";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/Breadcrumbs";
import { CodeWell } from "@/components/CodeWell";
import { Icon } from "@/components/Icon";
import { SavePromptButton, type SaveSource } from "@/components/SavePromptButton";
import { Toast } from "@/components/Toast";
import { WorkflowContextBar } from "@/components/WorkflowContextBar";
import type { WorkflowReturnContext } from "@/lib/workflows/context";
import { keepWorkflow } from "@/lib/workflows/links";
import { EcosystemLinks } from "@/components/EcosystemLinks";
import type { Template } from "@/data/types";
import type { EcosystemLink } from "@/data/ecosystem";
import { ProviderOpenActions } from "@/components/detail/ProviderOpenActions";
import type { BookmarkTarget } from "@/lib/bookmarks/schema";
import { copyText } from "@/lib/clipboard";
import type { Answers } from "@/lib/buildPrompt";
import {
  blankTemplateAnswers,
  suggestedTemplateAnswers,
  type InputBlock,
  type OptionalToggleBlock,
  type TemplateAnswers,
  type TemplateDefinition,
} from "@/lib/templates/model";
import { compileTemplate } from "@/lib/templates/compiler";
import {
  compatibleDraftAnswers,
  durableFillPrefix,
  fillAuthReturnPath,
  fillSessionKey,
  fillStorage,
  makeFillDraft,
  newestFillDraft,
  readActiveFill,
  templateRevisionKey,
  writeDurableFillDraft,
  type FillDraft,
} from "@/lib/templates/fillDraft";
import { provenanceFromTemplate } from "@/lib/templates/provenance";
import { storeEditAsPromptDraft } from "@/lib/templates/editAsPrompt";
import { trackUse, trackView } from "@/lib/metrics/track";
import type { MetricTarget } from "@/lib/metrics/schema";
import "./UnifiedTemplateFill.css";

type RestoreCandidate = { draft: FillDraft; stale: boolean };

function toSavedAnswers(definition: TemplateDefinition, answers: TemplateAnswers): Answers {
  const fields: Record<string, string> = {};
  const checks: Record<string, boolean> = {};
  for (const block of definition.document.blocks) {
    if (block.kind === "input") fields[block.id] = typeof answers[block.id] === "string" ? answers[block.id] as string : "";
    if (block.kind === "optional_toggle") checks[block.id] = answers[block.id] === true;
  }
  return { fields, checks };
}

function InputControl({
  block,
  value,
  invalid,
  onChange,
}: {
  block: InputBlock;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  const errorId = `${block.id}-error`;
  const helperId = block.helper ? `${block.id}-helper` : undefined;
  const labelId = `${block.id}-label`;
  const describedBy = [helperId, invalid ? errorId : undefined].filter(Boolean).join(" ") || undefined;
  const pills = block.input_type === "single_choice" && block.presentation === "pills";
  return (
    <div className={`ut-question${invalid ? " has-error" : ""}`}>
      <label id={labelId} htmlFor={pills ? undefined : block.id}>
        {block.label} {block.required && <span className="ut-required">Required</span>}
      </label>
      {block.helper && <p id={helperId} className="ut-helper">{block.helper}</p>}
      {block.input_type === "long_text" ? (
        <textarea
          id={block.id}
          className="textarea"
          value={value}
          placeholder={block.placeholder}
          aria-invalid={invalid}
          aria-required={block.required}
          required={block.required}
          aria-describedby={describedBy}
          maxLength={4000}
          rows={5}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : pills ? (
        <div
          id={block.id}
          className="ut-pills"
          role="radiogroup"
          aria-labelledby={labelId}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          aria-required={block.required}
        >
          {(block.options ?? []).map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={value === option}
              className={`ut-pill${value === option ? " is-selected" : ""}`}
              onClick={() => onChange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      ) : block.input_type === "single_choice" ? (
        <select
          id={block.id}
          className="select"
          value={value}
          aria-invalid={invalid}
          aria-required={block.required}
          required={block.required}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Choose one</option>
          {(block.options ?? []).map((option) => <option key={option}>{option}</option>)}
        </select>
      ) : (
        <input
          id={block.id}
          className="input"
          value={value}
          placeholder={block.placeholder}
          aria-invalid={invalid}
          aria-required={block.required}
          required={block.required}
          aria-describedby={describedBy}
          maxLength={4000}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {invalid && <p id={errorId} className="ut-error">Answer this required question.</p>}
    </div>
  );
}

function ToggleControl({
  block,
  selected,
  onChange,
}: {
  block: OptionalToggleBlock;
  selected: boolean;
  onChange: (selected: boolean) => void;
}) {
  return (
    <label className="ut-toggle">
      <input type="checkbox" checked={selected} onChange={(event) => onChange(event.target.checked)} />
      <span>
        <strong>{block.label}</strong>
        {block.helper && <small>{block.helper}</small>}
      </span>
    </label>
  );
}

type TemplateFillProps = {
  definition: TemplateDefinition;
  breadcrumbs: BreadcrumbItem[];
  source?: SaveSource;
  initialAnswers?: TemplateAnswers;
  savedPromptId?: string;
  saveDefaultName?: string;
  bookmarkTarget?: BookmarkTarget;
  ownerEditHref?: string;
  mode?: "fill" | "test";
  onBackToBuild?: () => void;
  workflowContext?: WorkflowReturnContext | null;
  ecosystemLinks?: EcosystemLink[];
  repeat?: Template["repeat"];
};

export function UnifiedTemplateFill(props: TemplateFillProps) {
  const key = props.savedPromptId ?? fillSessionKey(props.definition);
  return <TemplateFillSession key={key} {...props} />;
}

function TemplateFillSession({
  definition,
  breadcrumbs,
  source,
  initialAnswers,
  savedPromptId,
  saveDefaultName,
  bookmarkTarget,
  ownerEditHref,
  mode = "fill",
  onBackToBuild,
  workflowContext,
  ecosystemLinks,
  repeat,
}: TemplateFillProps) {
  const router = useRouter();
  const previewRef = useRef<HTMLElement>(null);
  const blank = useMemo(() => blankTemplateAnswers(definition.document), [definition.document]);
  const [answers, setAnswers] = useState<TemplateAnswers>(() => initialAnswers ?? blank);
  const [view, setView] = useState<"form" | "prompt">("form");
  const [restoreCandidate, setRestoreCandidate] = useState<RestoreCandidate | null>(null);
  const [restoreNotice, setRestoreNotice] = useState("");
  const [previousInput, setPreviousInput] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const useDrafts = mode === "fill" && !initialAnswers && !savedPromptId;
  const [hydrated, setHydrated] = useState(false);
  const restoredRef = useRef(false);
  const authId = useRef("");
  const compiled = useMemo(() => compileTemplate(definition, answers), [answers, definition]);
  const interactive = definition.document.blocks.filter(
    (block): block is InputBlock | OptionalToggleBlock =>
      block.enabled && (block.kind === "input" || block.kind === "optional_toggle")
  );
  const savedAnswers = useMemo(() => toSavedAnswers(definition, answers), [answers, definition]);
  const provenance = useMemo(() => provenanceFromTemplate(definition), [definition]);
  const metricTarget = useMemo<MetricTarget | undefined>(() => {
    if (bookmarkTarget?.kind !== "catalog" && bookmarkTarget?.kind !== "user_template") return undefined;
    return { kind: bookmarkTarget.kind, key: bookmarkTarget.key };
  }, [bookmarkTarget?.key, bookmarkTarget?.kind]);
  const groupMap = useMemo(
    () => new Map(definition.document.form_groups.map((group) => [group.id, group])),
    [definition.document.form_groups]
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (mode === "fill" && metricTarget) trackView(metricTarget);
  }, [metricTarget, mode]);

  useEffect(() => {
    if (!useDrafts || restoredRef.current) return;
    restoredRef.current = true;
    const url = new URL(window.location.href);
    const local = fillStorage("localStorage");
    let active: FillDraft | null = null;
    if (url.searchParams.get("restoreDraft") === "1") {
      const id = url.searchParams.get("fillId");
      if (id) active = readActiveFill(local, definition, id);
      url.searchParams.delete("restoreDraft");
      url.searchParams.delete("fillId");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }

    active ??= readActiveFill(fillStorage("sessionStorage"), definition);
    const restored = active && compatibleDraftAnswers(active, definition);
    if (restored && Object.values(restored.answers).some(Boolean)) {
      setAnswers({ ...blank, ...restored.answers });
    } else {
      const newest = newestFillDraft(local, definition.identity.template_key);
      if (newest) {
        setRestoreCandidate({ draft: newest, stale: newest.revision_key !== templateRevisionKey(definition) });
      }
    }
    setHydrated(true);
  }, [blank, definition, useDrafts]);

  useEffect(() => {
    // Wait for the restored answers to render before writing anything back.
    if (!useDrafts || !hydrated) return;
    try {
      const key = fillSessionKey(definition);
      if (Object.values(answers).some(Boolean)) {
        window.sessionStorage.setItem(key, JSON.stringify(makeFillDraft(definition, answers)));
      } else {
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Active state remains in memory when session storage is unavailable.
    }
  }, [answers, definition, hydrated, useDrafts]);

  const patchAnswer = useCallback((id: string, value: string | boolean) => {
    setCopied(false);
    if (id === repeat?.clearField) setPreviousInput(null);
    setAnswers((current) => ({ ...current, [id]: value }));
  }, [repeat]);

  const revealValidation = useCallback(() => {
    setShowErrors(true);
    setView("form");
    requestAnimationFrame(() => summaryRef.current?.focus());
  }, []);

  const copy = useCallback(async () => {
    if (!compiled.actions.can_copy) {
      revealValidation();
      return;
    }
    if (await copyText(compiled.text)) {
      if (metricTarget) trackUse(metricTarget, "copy");
      setCopied(true);
      setToast("Prompt copied to clipboard");
      window.setTimeout(() => setCopied(false), 1600);
    } else {
      setToast("Copy failed. Select the Prompt text and copy it manually.");
    }
  }, [compiled, metricTarget, revealValidation]);

  const persistFill = useCallback((id?: string) => {
    const result = writeDurableFillDraft(fillStorage("localStorage"), definition, answers, id);
    if (result === "saved") {
      if (!id) {
        setRestoreCandidate(null);
        setToast("Your answers were saved on this device for 30 days");
      }
    } else if (result === "too_large") {
      setToast("Local draft storage is full. Remove an older draft and try again.");
    } else {
      setToast("This browser could not save your answers. Keep this page open or copy your Prompt.");
    }
    return result === "saved";
  }, [answers, definition]);

  const authGateNext = useCallback(() => {
    authId.current = crypto.randomUUID();
    return fillAuthReturnPath(window.location.href, authId.current);
  }, []);

  const startFresh = useCallback(() => {
    setAnswers(blank);
    setPreviousInput(null);
    setCopied(false);
    setRestoreCandidate(null);
    setRestoreNotice("");
    setShowErrors(false);
    const prefix = durableFillPrefix(definition.identity.template_key);
    try {
      const storage = window.localStorage;
      const remove: string[] = [];
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (key?.startsWith(prefix)) remove.push(key);
      }
      remove.forEach((key) => storage.removeItem(key));
    } catch {
      setToast("The form is clear, but this browser could not remove earlier drafts.");
    }
  }, [blank, definition]);

  const restore = useCallback(() => {
    if (!restoreCandidate) return;
    setPreviousInput(null);
    const compatible = compatibleDraftAnswers(restoreCandidate.draft, definition);
    setAnswers({ ...blank, ...compatible.answers });
    setRestoreNotice(
      restoreCandidate.stale
        ? `Restored ${compatible.restored} answer${compatible.restored === 1 ? "" : "s"}. ${compatible.skipped} could not be restored because the Template changed.`
        : "Saved answers restored."
    );
    setRestoreCandidate(null);
  }, [blank, definition, restoreCandidate]);

  const editAsPrompt = useCallback(() => {
    if (!compiled.actions.can_save_prompt) return;
    if (!storeEditAsPromptDraft({
      name: `${definition.metadata.title} — Prompt`,
      body: compiled.text,
      provenance,
      created_at: new Date().toISOString(),
    })) {
      setToast("This browser could not open the editor. Copy your Prompt to keep it.");
      return;
    }
    router.push(keepWorkflow(`/build/prompt?templateDraft=${encodeURIComponent(provenance.template_key)}`, workflowContext));
  }, [compiled.actions.can_save_prompt, compiled.text, definition.metadata.title, provenance, router, workflowContext]);

  const reviewPrompt = () => {
    setView("prompt");
    requestAnimationFrame(() => {
      const preview = previewRef.current;
      preview?.focus({ preventScroll: true });
      preview?.scrollIntoView({ block: "start" });
    });
  };

  const requiredMissing = compiled.completion.missing_required_block_ids;
  const requiredCount = compiled.completion.required_count;
  const requiredAnswered = compiled.completion.required_answered_count;
  let previousGroup: string | undefined;

  return (
    <main className={`unified-template-fill${mode === "test" ? " is-test" : ""}`}>
      <Toast show={Boolean(toast)} message={toast} />
      <header className="ut-topbar">
        <Breadcrumbs items={breadcrumbs} />
        <div className="ut-top-actions">
          {mode === "test" && onBackToBuild && (
            <button className="btn btn-ghost btn-sm" onClick={onBackToBuild}>Back to build</button>
          )}
          {bookmarkTarget && <BookmarkButton compact target={bookmarkTarget} />}
          {ownerEditHref && <Link className="btn btn-ghost btn-sm" href={ownerEditHref}><Icon name="wrench" size={14} /> Edit Template</Link>}
        </div>
      </header>

      {workflowContext && <WorkflowContextBar context={workflowContext} />}
      {restoreCandidate && (
        <aside className="ut-restore" aria-label="Saved answers available">
          <div>
            <strong>{restoreCandidate.stale ? "This Template changed since you saved these answers." : "Continue with your saved answers?"}</strong>
            <p>{restoreCandidate.stale ? "Compatible answers can be restored. Anything that no longer matches stays blank. Start fresh removes all saved answers for this Template from this device." : "Your new session stays blank until you choose Restore. Start fresh removes these saved answers from this device."}</p>
          </div>
          <div className="ut-restore-actions">
            <button className="btn btn-primary btn-sm" onClick={restore}>Restore</button>
            <button className="btn btn-ghost btn-sm" onClick={startFresh}>Start fresh</button>
          </div>
        </aside>
      )}
      {restoreNotice && <p className="ut-restore-notice" role="status">{restoreNotice}</p>}

      <div className="ut-view-switch" role="group" aria-label={mode === "test" ? "Template Test view" : "Template view"}>
        <button aria-pressed={view === "form"} onClick={() => setView("form")}>Form</button>
        <button aria-pressed={view === "prompt"} onClick={() => setView("prompt")}>Prompt</button>
      </div>

      <div className="ut-workspace" data-view={view}>
        <section className="ut-form panel" aria-labelledby="ut-title">
          <div className="ut-heading">
            <div className="icon-tile"><Icon name={definition.metadata.icon} size={18} /></div>
            <div>
              {mode === "test" && <span className="ut-eyebrow">Test as user</span>}
              <h1 id="ut-title">{definition.metadata.title}</h1>
              <p>{definition.metadata.outcome || "Fill what matters to generate your Prompt."}</p>
            </div>
          </div>

          <div className="ut-progress">
            <span>{requiredCount ? <><b>{requiredAnswered} of {requiredCount}</b> required</> : <b>Fill what matters</b>}</span>
            <span>{interactive.length - requiredCount} optional</span>
          </div>

          {showErrors && compiled.blocking_issues.length > 0 && (
            <div className="ut-validation-summary" ref={summaryRef} tabIndex={-1} role="alert">
              <strong>{compiled.blocking_issues.every((item) => item.code === "missing_required_answer") ? "Finish the required questions before using this Prompt." : "This Template needs attention before it can generate a Prompt."}</strong>
              <ul>
                {compiled.blocking_issues.map((item) => (
                  <li key={`${item.code}-${item.source_block_id}`}>
                    {item.source_block_id ? (
                      <a
                        href={`#${item.source_block_id}`}
                        onClick={(event) => {
                          event.preventDefault();
                          const target = document.getElementById(item.source_block_id!);
                          const focusTarget = target?.matches('[role="radiogroup"]')
                            ? target.querySelector<HTMLElement>('[role="radio"]')
                            : target;
                          focusTarget?.focus();
                        }}
                      >{item.message}</a>
                    ) : item.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="ut-questions">
            {interactive.map((block) => {
              const group = block.group_id ? groupMap.get(block.group_id) : undefined;
              const showGroup = Boolean(group && previousGroup !== block.group_id);
              previousGroup = block.group_id;
              return (
                <div key={block.id} className="ut-question-wrap">
                  {showGroup && group && (
                    <header className="ut-group-heading">
                      <h2>{group.title}</h2>
                      {group.description && <p>{group.description}</p>}
                    </header>
                  )}
                  {repeat?.clearField === block.id && previousInput !== null && (
                    <div className="ut-repeat-reset" role="status">
                      <span>Format kept. Add fresh notes.</span>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => patchAnswer(block.id, previousInput)}>Undo</button>
                    </div>
                  )}
                  {block.kind === "input" ? (
                    <InputControl
                      block={block}
                      value={typeof answers[block.id] === "string" ? answers[block.id] as string : ""}
                      invalid={showErrors && requiredMissing.includes(block.id)}
                      onChange={(value) => patchAnswer(block.id, value)}
                    />
                  ) : (
                    <ToggleControl block={block} selected={answers[block.id] === true} onChange={(value) => patchAnswer(block.id, value)} />
                  )}
                </div>
              );
            })}
          </div>

          {(mode === "test" || useDrafts) && (
            <div className="ut-form-actions">
              {mode === "test" ? (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={() => setAnswers(suggestedTemplateAnswers(definition.document))}>Load suggested answers</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setAnswers(blank)}>Reset test answers</button>
                </>
              ) : (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={() => persistFill()}>Save for later</button>
                  <button className="btn btn-ghost btn-sm" onClick={startFresh}>Start fresh</button>
                </>
              )}
            </div>
          )}
        </section>

        <aside className="ut-prompt" ref={previewRef} tabIndex={-1} aria-label="Generated Prompt">
          <div className="ut-prompt-status">
            <span><span className={`ut-status-dot${compiled.is_actionable ? " is-ready" : ""}`} />{compiled.is_actionable ? "Prompt ready" : "Synced with form"}</span>
            <span>{compiled.text.length.toLocaleString()} characters</span>
          </div>
          <CodeWell
            title={`${definition.metadata.slug ?? "generated-prompt"}.md`}
            segments={compiled.segments}
            tokens={Math.max(1, Math.ceil(compiled.text.length / 4))}
            kb={(new TextEncoder().encode(compiled.text).length / 1024).toFixed(1)}
            empty={<span className="ut-empty-prompt">Your Prompt appears here as you answer.</span>}
          />
          <div className="ut-output-actions">
            <ProviderOpenActions
              disabled={!compiled.actions.can_open_provider}
              text={compiled.text}
              metricTarget={metricTarget}
            />
            <button className="btn btn-primary" onClick={() => void copy()}>
              <Icon name={copied ? "check" : "copy"} size={15} /> {copied ? "Copied" : "Copy Prompt"}
            </button>
          </div>
          <div className="ut-secondary-actions">
            <button className="btn btn-ghost btn-sm" disabled={!compiled.actions.can_save_prompt} onClick={editAsPrompt}>
              <Icon name="wrench" size={14} /> Edit as Prompt
            </button>
            <SavePromptButton
              {...(source && source.kind !== "community"
                ? { source, generatedBody: compiled.text }
                : { customBody: compiled.text })}
              available={compiled.actions.can_save_prompt}
              savedPromptId={savedPromptId}
              answers={savedAnswers}
              defaultName={saveDefaultName ?? definition.metadata.title}
              provenance={provenance}
              onAuthGateNavigate={useDrafts ? () => persistFill(authId.current) : undefined}
              authGateNext={useDrafts ? authGateNext : undefined}
              variant="outline"
            />
          </div>
          {repeat && compiled.actions.can_copy && (
            <button type="button" className="btn btn-ghost ut-repeat" onClick={() => {
              const value = answers[repeat.clearField];
              if (typeof value !== "string") return;
              setPreviousInput(value);
              setAnswers(current => ({ ...current, [repeat.clearField]: "" }));
              setView("form");
              setCopied(false);
              setToast("");
              setShowErrors(false);
              requestAnimationFrame(() => {
                const input = document.getElementById(repeat.clearField);
                input?.focus({ preventScroll: true });
                input?.scrollIntoView({ block: "center" });
              });
            }}>
              {repeat.label} <Icon name="arrow-right" size={15} />
            </button>
          )}
          {!compiled.actions.can_save_prompt && compiled.actions.save_disabled_reason && (
            <p className="ut-action-note">{compiled.actions.save_disabled_reason}</p>
          )}
        </aside>
      </div>

      {ecosystemLinks && <EcosystemLinks links={ecosystemLinks} workflowContext={workflowContext} />}
      <div className="ut-mobile-action">
        {view === "form" ? (
          <button className="btn btn-primary" onClick={reviewPrompt}>Review Prompt <Icon name="arrow-right" size={15} /></button>
        ) : (
          <button className="btn btn-primary" onClick={() => void copy()}><Icon name={copied ? "check" : "copy"} size={15} /> {copied ? "Copied" : "Copy Prompt"}</button>
        )}
      </div>
    </main>
  );
}

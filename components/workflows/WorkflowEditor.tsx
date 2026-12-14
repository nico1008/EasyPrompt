"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLocalDraft, type DraftStatus } from "@/lib/drafts/useLocalDraft";
import { buildDraftKey, starterHref } from "@/lib/drafts/build";
import { resolveWorkflowLinkedItem, type Workflow } from "@/data/workflows";
import { WorkflowLinks } from "./WorkflowLinks";
import { useRouter } from "next/navigation";
import { AuthGatedButton, currentAuthNext } from "@/components/AuthGatedButton";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Icon } from "@/components/Icon";
import { BuilderTitleField } from "@/components/builder/BuilderTitleField";
import { CATEGORIES } from "@/data/templates";
import { createWorkflowAction, updateWorkflowAction, type WorkflowActionState } from "@/lib/userWorkflows/actions";
import {
  catalogWorkflowToDraft,
  validateWorkflowDraft,
  workflowDraftSaveError,
  type WorkflowDocumentV1,
  type WorkflowDraft,
} from "@/lib/userWorkflows/schema";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useSupabaseAccountState } from "@/lib/supabase/useUser";

const emptyDocument = (): WorkflowDocumentV1 => ({ version: 1, prerequisites: [], steps: [] });
const emptyStep = (): WorkflowDocumentV1["steps"][number] => ({
  id: crypto.randomUUID(), title: "", duration: "", explanation: "", linkedItems: [], inlinePrompts: [], deliverables: [], tips: [],
});
// Keep whitespace and trailing newlines while typing. Clean lists at the save boundary.
const lines = (value: string) => value ? value.split("\n") : [];
const clean = (items: string[]) => items.map(item => item.trim()).filter(Boolean);

function libraryDraft(draft: WorkflowDraft): WorkflowDraft {
  return {
    ...draft,
    document: {
      ...draft.document,
      prerequisites: clean(draft.document.prerequisites),
      steps: draft.document.steps.map(step => ({
        ...step, deliverables: clean(step.deliverables), tips: clean(step.tips),
      })),
    },
  };
}

function fromExample(source: Workflow) {
  const draft = catalogWorkflowToDraft(source);
  for (const step of draft.document.steps) {
    for (const item of step.linkedItems) {
      const type = item.kind === "catalog_template" ? "template" : "prompt";
      item.titleSnapshot = resolveWorkflowLinkedItem({ type, slug: item.key })?.title ?? item.key;
    }
  }
  return draft;
}

export type WorkflowEditorInitial = WorkflowDraft & { id: string; revision: number };

const blankWorkflowDraft = (): WorkflowDraft => ({
  title: "",
  category: CATEGORIES[0].id,
  blurb: "",
  overview: "",
  timeLabel: "",
  document: emptyDocument(),
});

function WorkflowSaveButton({ pending, disabled, persist }: { pending: boolean; disabled: boolean; persist: () => boolean }) {
  const { account } = useSupabaseAccountState();
  if (!isSupabaseConfigured()) return null;

  if (!account) {
    return (
      <AuthGatedButton
        className="btn btn-primary"
        disabled={disabled}
        onBeforeAuthNavigate={persist}
        next={() => currentAuthNext("/build/workflow")}
        prompt={{
          title: "Save this Workflow",
          body: "Create an account to save this Workflow to My Library.",
        }}
      >
        Save Workflow
      </AuthGatedButton>
    );
  }

  return (
    <button className="btn btn-primary" type="submit" disabled={pending || disabled}>
      {pending ? "Saving…" : "Save Workflow"}
    </button>
  );
}

export function WorkflowEditor({ initial, source }: { initial?: WorkflowEditorInitial; source?: Workflow }) {
  const router = useRouter();
  const [draft, setDraft] = useState<WorkflowDraft>(() => initial ?? (source ? fromExample(source) : blankWorkflowDraft()));
  const [draftStatus, setDraftStatus] = useState<DraftStatus>();
  const [activeStep, setActiveStep] = useState<string | null>(draft.document.steps[0]?.id ?? null);
  const [revision, setRevision] = useState(initial?.revision ?? 1);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(initial ?? blankWorkflowDraft())
  );
  const action = initial ? updateWorkflowAction : createWorkflowAction;
  const [state, submit, pending] = useActionState<WorkflowActionState, FormData>(action, {});
  const storageKey = buildDraftKey("workflow", source ? "new-from-" + source.slug : "new");
  const draftSnapshot = useMemo(() => JSON.stringify(draft), [draft]);
  const dirty = draftSnapshot !== savedSnapshot;
  const saveError = workflowDraftSaveError(draft);
  const validation = useMemo(() => validateWorkflowDraft(draft), [draft]);
  const valid = validation.success;
  const issue = validation.error?.issues[0];
  const canSave = dirty && valid && !saveError;
  const submittedSnapshotRef = useRef<string | null>(null);
  const stateIsCurrent = submittedSnapshotRef.current === draftSnapshot;
  const currentErrors = stateIsCurrent ? state.errors : undefined;

  const { clear, persistNow } = useLocalDraft({
    key: storageKey,
    enabled: !initial,
    value: draft,
    flushOnExit: true,
    hasContent: dirty,
    serialize: () => valid ? draftSnapshot : null,
    parse(raw) {
      if (!raw) return null;
      try {
        const parsed = validateWorkflowDraft(JSON.parse(raw));
        return parsed.success ? parsed.data : null;
      } catch { return null; }
    },
    onRestore(value) {
      setDraft(value);
      setActiveStep(value.document.steps[0]?.id ?? null);
    },
    onStatus: setDraftStatus,
  });

  useEffect(() => {
    if (!state.ok) return;
    if (submittedSnapshotRef.current) setSavedSnapshot(submittedSnapshotRef.current);
    if (!initial && state.id) {
      clear();
      router.replace(`/my/workflows/${state.id}/edit`);
    }
    if (state.revision) setRevision(state.revision);
  }, [initial, router, state, clear]);

  useEffect(() => {
    if (!dirty || (!initial && valid && draftStatus !== "unavailable")) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty, initial, valid, draftStatus]);

  const status = pending ? "Saving…"
    : stateIsCurrent && state.conflict ? "Newer changes exist"
    : currentErrors?.[0] ?? (
      !valid ? "Check fields before saving"
      : initial ? dirty ? "Unsaved changes" : "Saved"
      : draftStatus === "unavailable" ? "Browser storage unavailable"
      : dirty && draftStatus === "saved" ? "Draft in this browser" : ""
    );
  const set = <K extends keyof WorkflowDraft>(key: K, value: WorkflowDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };
  const setDocument = (document: WorkflowDocumentV1) => set("document", document);
  const updateStep = (index: number, patch: Partial<WorkflowDocumentV1["steps"][number]>) => {
    const steps = [...draft.document.steps];
    steps[index] = { ...steps[index], ...patch };
    setDocument({ ...draft.document, steps });
  };
  const revealStep = (id: string, focusTitle = false) => {
    setActiveStep(id);
    requestAnimationFrame(() => {
      const panel = document.getElementById(`edit-step-${id}`);
      if (focusTitle) panel?.querySelector("input")?.focus({ preventScroll: true });
      panel?.scrollIntoView({ block: "start" });
    });
  };
  const removeStep = (index: number) => {
    if (!confirm("Remove this step and its content?")) return;
    const steps = draft.document.steps.filter((_, position) => position !== index);
    setDocument({ ...draft.document, steps });
    if (draft.document.steps[index].id === activeStep) {
      const next = steps[index] ?? steps[index - 1];
      if (next) revealStep(next.id);
      else setActiveStep(null);
    }
  };
  const addStep = () => {
    if (draft.document.steps.length >= 40) return;
    const step = emptyStep();
    setDocument({ ...draft.document, steps: [...draft.document.steps, step] });
    revealStep(step.id, true);
  };
  const move = (index: number, direction: -1 | 1) => {
    const steps = [...draft.document.steps];
    const next = index + direction;
    if (next < 0 || next >= steps.length) return;
    [steps[index], steps[next]] = [steps[next], steps[index]];
    setDocument({ ...draft.document, steps });
  };

  return (
    <main className="workflow-editor-page">
      <h1 className="sr-only">Workflow builder</h1>
      <form
        action={submit}
        className="workflow-editor"
        onSubmit={(event) => {
          if (!canSave) {
            event.preventDefault();
            return;
          }
          submittedSnapshotRef.current = draftSnapshot;
        }}
      >
        <input type="hidden" name="id" value={initial?.id ?? ""} />
        <input type="hidden" name="revision" value={revision} />
        <input type="hidden" name="payload" value={JSON.stringify(libraryDraft(draft))} />

        <div className="we-head">
          <div className="we-nav">
            <Breadcrumbs
              items={[
                { href: initial ? "/my" : "/build", label: initial ? "My Library" : "Build" },
                { label: initial ? draft.title || "Untitled Workflow" : "Workflow editor" },
              ]}
            />
          </div>
          <header className="we-topbar">
            <BuilderTitleField
              kind="workflow"
              value={draft.title}
              onValueChange={(title) => set("title", title)}
              placeholder="Untitled Workflow"
              maxLength={100}
              className="we-title-editor"
            />
            <div className="we-save-cluster">
              <span className={`we-save-status${dirty ? " is-dirty" : ""}${state.conflict ? " is-error" : ""}`} aria-live="polite">
                {status}
              </span>
              <WorkflowSaveButton persist={persistNow} pending={pending} disabled={!canSave} />
            </div>
          </header>
        </div>

        <div className={draft.document.steps.length ? "we-shell" : "we-shell we-start"}>
          {!!draft.document.steps.length && <aside className="we-outline" aria-label="Workflow structure">
            <div className="we-outline-head">
              <span>Structure</span>
              <strong>{draft.document.steps.length} {draft.document.steps.length === 1 ? "step" : "steps"}</strong>
            </div>
            <nav>
              {draft.document.steps.map((step, index) => (
                <a href={`#edit-step-${step.id}`} key={step.id} className="we-outline-step" aria-current={activeStep === step.id ? "step" : undefined} onClick={event => { event.preventDefault(); revealStep(step.id); }}>
                  <span>{index + 1}</span><span>{step.title || `Untitled step ${index + 1}`}</span>
                </a>
              ))}
            </nav>
            <button type="button" className="we-add-outline" disabled={draft.document.steps.length >= 40} onClick={addStep}><Icon name="plus" size={15} />Add step</button>
          </aside>}

          <div className="we-canvas">
            {!valid && <div role="alert" className="we-errors">Draft paused. {typeof issue?.path[2] === "number" && issue.path[1] === "steps" ? "Step " + (issue.path[2] + 1) + " · " : ""}
              {issue?.path.includes("titleSnapshot") ? "Give each link a display title." :
                issue?.path.includes("tips") ? "Use up to 30 tips, each up to 400 characters." :
                issue?.path.includes("deliverables") ? "Use up to 30 deliverables, each up to 240 characters." :
                issue?.path.includes("prerequisites") ? "Use up to 30 prerequisites, each up to 300 characters." : issue?.message}</div>}
            <details className="we-section" id="workflow-details">
              <summary>Workflow details & preparation</summary>
              <div className="we-fields-grid">
                <label className="we-field"><span>Category</span><select className="select" value={draft.category} onChange={(event) => set("category", event.target.value)}>{CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}</select></label>
                <label className="we-field"><span>Time estimate</span><input className="input" value={draft.timeLabel} onChange={(event) => set("timeLabel", event.target.value)} maxLength={100} placeholder="e.g. 30 min active work" /></label>
                <label className="we-field we-field-wide"><span>Short description</span><textarea className="textarea we-textarea-short" value={draft.blurb} onChange={(event) => set("blurb", event.target.value)} maxLength={300} placeholder="A concise description for Workflow cards and listings." /><small>{draft.blurb.length}/300</small></label>
                <label className="we-field we-field-wide"><span>Overview</span><textarea className="textarea" value={draft.overview} onChange={(event) => set("overview", event.target.value)} maxLength={2000} placeholder="Explain the outcome, when to use this Workflow, and what a successful run produces." /><small>{draft.overview.length}/2000</small></label>
              </div>
              <label className="we-field"><span>Prerequisites</span><textarea className="textarea" value={draft.document.prerequisites.join("\n")} onChange={(event) => setDocument({ ...draft.document, prerequisites: lines(event.target.value) })} placeholder={"One item per line\nResearch notes\nAudience and goal"} /><small>One item per line</small></label>
            </details>

            <section className="we-steps-section" aria-label="Workflow steps">
              {!draft.document.steps.length && (
                <div className="we-empty">
                  <h2>What happens first?</h2>
                  <p>Give each step a goal and instructions. Link a Template or Prompt wherever someone needs it.</p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={addStep}><Icon name="plus" size={14} />Add first step</button>
                  {!initial && !source && <Link href={starterHref("workflow")}>Try a website UX review <Icon name="arrow-right" size={14} /></Link>}
                </div>
              )}

              {draft.document.steps.map((step, index) => (
                <fieldset className="we-step" id={`edit-step-${step.id}`} key={step.id}>
                  <legend>Step {index + 1}</legend>
                  <div className="we-step-toolbar">
                    <button className="we-toggle" type="button" aria-expanded={activeStep === step.id}
                      onClick={() => activeStep === step.id ? setActiveStep(null) : revealStep(step.id)}>
                      <Icon name="chevron" size={14} />
                      <span className="we-step-index">{String(index + 1).padStart(2, "0")}</span>
                      <strong>{step.title || "Untitled step"}</strong>
                    </button>
                    <div className="we-order">
                      <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move step ${index + 1} up`}>↑</button>
                      <button type="button" disabled={index === draft.document.steps.length - 1} onClick={() => move(index, 1)} aria-label={`Move step ${index + 1} down`}>↓</button>
                      <button type="button" className="we-remove-icon" aria-label={`Remove step ${index + 1}`} onClick={() => removeStep(index)}><Icon name="trash" size={15} /></button>
                    </div>
                  </div>

                  <div hidden={activeStep !== step.id}>
                    <div className="we-step-fields">
                      <label className="we-field"><span>Step title</span><input className="input" maxLength={120} value={step.title} onChange={(event) => updateStep(index, { title: event.target.value })} placeholder="Name the outcome of this step" /></label>
                      <label className="we-field"><span>Time estimate</span><input className="input" maxLength={80} value={step.duration} onChange={(event) => updateStep(index, { duration: event.target.value })} placeholder="e.g. 8 min active work" /></label>
                      <label className="we-field we-field-wide"><span>Instructions</span><textarea className="textarea we-textarea-short" maxLength={1200} value={step.explanation} onChange={(event) => updateStep(index, { explanation: event.target.value })} placeholder="What should someone do, and why does it matter?" /></label>
                    </div>

                    <WorkflowLinks links={step.linkedItems} onChange={linkedItems => updateStep(index, { linkedItems })} />

                    <div className="we-resource-group">
                      <div className="we-resource-head"><div><Icon name="code" size={16} /><span><strong>Inline prompt text</strong></span></div><button type="button" disabled={step.inlinePrompts.length >= 12} onClick={() => updateStep(index, { inlinePrompts: [...step.inlinePrompts, { id: crypto.randomUUID(), title: "", body: "" }] })}><Icon name="plus" size={14} />Add prompt text</button></div>
                      {step.inlinePrompts.map((prompt, promptIndex) => (
                        <div className="we-inline-prompt" key={prompt.id}>
                          <div className="we-inline-prompt-title"><span>Prompt text {promptIndex + 1}</span><button type="button" onClick={() => updateStep(index, { inlinePrompts: step.inlinePrompts.filter((_, itemIndex) => itemIndex !== promptIndex) })}><Icon name="trash" size={14} />Remove</button></div>
                          <label className="we-field"><span>Title</span><input className="input" placeholder="A clear label for this prompt text" maxLength={120} value={prompt.title} onChange={(event) => { const inlinePrompts = [...step.inlinePrompts]; inlinePrompts[promptIndex] = { ...prompt, title: event.target.value }; updateStep(index, { inlinePrompts }); }} /></label>
                          <label className="we-field"><span>Prompt text</span><textarea className="textarea we-prompt-textarea" placeholder="Write the complete prompt text here…" maxLength={12000} value={prompt.body} onChange={(event) => { const inlinePrompts = [...step.inlinePrompts]; inlinePrompts[promptIndex] = { ...prompt, body: event.target.value }; updateStep(index, { inlinePrompts }); }} /></label>
                        </div>
                      ))}
                    </div>

                    <details className="we-extras">
                      <summary>Deliverables & tips ({step.deliverables.length + step.tips.length})</summary>
                    <div className="we-list-fields">
                      <label className="we-field"><span>Deliverables</span><textarea className="textarea we-textarea-short" value={step.deliverables.join("\n")} onChange={(event) => updateStep(index, { deliverables: lines(event.target.value) })} placeholder={"One item per line\nFinished draft"} /><small>One item per line</small></label>
                      <label className="we-field"><span>Tips</span><textarea className="textarea we-textarea-short" value={step.tips.join("\n")} onChange={(event) => updateStep(index, { tips: lines(event.target.value) })} placeholder={"One item per line\nKeep the output specific"} /><small>One item per line</small></label>
                    </div>
                    </details>
                  </div>
                </fieldset>
              ))}
              {draft.document.steps.length > 0 && (
                <button type="button" className="btn btn-ghost we-next" onClick={addStep} disabled={draft.document.steps.length >= 40}>
                  <Icon name="plus" size={15} />{draft.document.steps.length >= 40 ? "40 step limit" : "Add next step"}
                </button>
              )}
            </section>

            {currentErrors?.length ? <div className="we-errors" role="alert"><strong>Check this Workflow before saving</strong><ul>{currentErrors.map((error) => <li key={error}>{error}</li>)}</ul></div> : null}
          </div>
        </div>

        <footer className="we-mobile-save"><span>{status}</span><WorkflowSaveButton persist={persistNow} pending={pending} disabled={!canSave} /></footer>
      </form>
    </main>
  );
}

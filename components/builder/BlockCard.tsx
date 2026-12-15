"use client";

/* The header summarizes a collapsed block. The menu handles insertion, inclusion,
 * reordering, duplication and removal. Alt+Up/Down moves the focused grip. */

import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Icon } from "@/components/Icon";
import { FieldControl } from "@/components/FieldControl";
import { PRESET_META, derivePrefix, blockTypeLabel, blockTypeIcon } from "@/lib/blocks/defaults";
import type { Block, FormGroupBlock, NoteBlock, OptionalToggleBlock, SectionBlock, VariableBlock } from "@/lib/blocks/types";
import type { Field } from "@/data/types";
import { usePopover } from "./usePopover";

export function BlockCard({
  block,
  index,
  total,
  dragOver,
  autoFocus,
  active,
  onChange,
  onToggleEnabled,
  onToggleCollapsed,
  onDuplicate,
  onDelete,
  onMove,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
  onFocused,
  onInsertAfter,
}: {
  block: Block;
  index: number;
  total: number;
  dragOver: boolean;
  autoFocus: boolean;
  active: boolean;
  onChange: (next: Block) => void;
  onToggleEnabled: () => void;
  onToggleCollapsed: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (dir: -1 | 1) => void;
  onDragStart: () => void;
  onDragOver: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
  onFocused: () => void;
  onInsertAfter: () => void;
}) {
  const firstFieldRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const menu = usePopover();
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (autoFocus && firstFieldRef.current) {
      firstFieldRef.current.focus();
      if (firstFieldRef.current instanceof HTMLInputElement) firstFieldRef.current.select();
      onFocused();
    }
  }, [autoFocus, onFocused]);

  // Reset the delete confirmation whenever the menu closes.
  useEffect(() => {
    if (!menu.open) setConfirmDelete(false);
  }, [menu.open]);

  const onGripKey = (e: KeyboardEvent) => {
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      onMove(e.key === "ArrowUp" ? -1 : 1);
    }
  };

  const typeLabel = blockTypeLabel(block);
  const typeIcon = blockTypeIcon(block);
  const title = block.kind === "section" ? block.heading : block.kind === "variable" ? block.field.label :
    block.kind === "form_group" ? block.title : block.kind === "optional_toggle" ? block.label : typeLabel;
  const summary = block.kind === "section" ? block.body : block.kind === "note" ? block.text :
    block.kind === "variable" ? typeLabel : "";
  const hasBody = block.kind !== "divider";

  return (
    <div
      id={`pb-block-${block.id}`}
      className={`pb-block${block.enabled ? "" : " is-off"}${dragOver ? " drag-over" : ""}${active ? " is-active" : ""}${block.kind === "divider" ? " is-divider" : ""}`}
      onDragOver={(e: DragEvent) => {
        e.preventDefault();
        onDragOver();
      }}
      onDrop={(e: DragEvent) => {
        e.preventDefault();
        onDrop();
      }}
    >
      <div className="pb-block-head">
        <button
          type="button"
          className="pb-grip"
          aria-label={`Move ${typeLabel} block. Drag, or press Alt with the arrow keys.`}
          title="Drag to reorder (Alt+↑/↓)"
          draggable
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onKeyDown={onGripKey}
        >
          <Icon name="menu" size={15} />
        </button>

        <button type="button" className="pb-toggle" aria-expanded={hasBody ? active : undefined}
          disabled={!hasBody} onClick={onToggleCollapsed}>
          <Icon name={typeIcon} size={16} />
          <span>
            <strong>{title.trim() || typeLabel}</strong>
            {!active && summary && <small>{summary}</small>}
          </span>
          {!block.enabled && <em>Excluded</em>}
          {hasBody && <Icon name="chevron" size={15} className={active ? "pb-rot-up" : undefined} />}
        </button>
        <span className="pb-block-controls">
          <div className="pb-pop-wrap" ref={menu.ref}>
            <button
              type="button"
              className="pb-iconbtn"
              aria-label={`Actions for ${title.trim() || typeLabel}`}
              aria-haspopup="menu"
              aria-expanded={menu.open}
              title="More"
              onClick={() => menu.setOpen((o) => !o)}
            >
              <Icon name="more" size={16} />
            </button>
            {menu.open && (
              <div className="pb-pop pb-pop-menu" role="menu">
                <button type="button" role="menuitem" className="pb-menu-item" onClick={() => {
                  menu.setOpen(false);
                  onInsertAfter();
                }}><Icon name="plus" size={15} /> Insert below</button>
                <button type="button" role="menuitem" className="pb-menu-item" onClick={() => {
                  onToggleEnabled();
                  menu.setOpen(false);
                }}><Icon name={block.enabled ? "eyeOff" : "eye"} size={15} />{block.enabled ? "Exclude block" : "Include block"}</button>
                <button
                  type="button"
                  role="menuitem"
                  className="pb-menu-item"
                  onClick={() => {
                    onDuplicate();
                    menu.setOpen(false);
                  }}
                >
                  <Icon name="copy" size={15} /> Duplicate
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pb-menu-item"
                  disabled={index === 0}
                  onClick={() => {
                    onMove(-1);
                    menu.setOpen(false);
                  }}
                >
                  <Icon name="chevron" size={15} className="pb-rot-up" /> Move up
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pb-menu-item"
                  disabled={index === total - 1}
                  onClick={() => {
                    onMove(1);
                    menu.setOpen(false);
                  }}
                >
                  <Icon name="chevron" size={15} /> Move down
                </button>
                <div className="pb-menu-sep" />
                {confirmDelete ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="pb-menu-item pb-danger"
                    onClick={() => {
                      onDelete();
                      menu.setOpen(false);
                    }}
                  >
                    <Icon name="trash" size={15} /> Confirm delete
                  </button>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    className="pb-menu-item pb-danger"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Icon name="trash" size={15} /> Delete
                  </button>
                )}
              </div>
            )}
          </div>
        </span>
      </div>

      {hasBody && active && (
        <div className="pb-block-body">
          {block.kind === "section" && (
            <SectionBody
              block={block}
              onChange={onChange}
              bodyRef={firstFieldRef as React.RefObject<HTMLTextAreaElement>}
            />
          )}
          {block.kind === "variable" && (
            <VariableBody
              block={block}
              onChange={onChange}
              labelRef={firstFieldRef as React.RefObject<HTMLInputElement>}
            />
          )}
          {block.kind === "optional_toggle" && (
            <OptionalToggleBody
              block={block}
              onChange={onChange}
              labelRef={firstFieldRef as React.RefObject<HTMLInputElement>}
            />
          )}
          {block.kind === "form_group" && (
            <FormGroupBody
              block={block}
              onChange={onChange}
              titleRef={firstFieldRef as React.RefObject<HTMLInputElement>}
            />
          )}
          {block.kind === "note" && (
            <NoteBody
              block={block}
              onChange={onChange}
              textRef={firstFieldRef as React.RefObject<HTMLTextAreaElement>}
            />
          )}
        </div>
      )}

      {block.kind === "divider" && (
        <div className="pb-divider-body">
          <span className="pb-divider-rule" aria-hidden="true" />
          <span className="pb-divider-hint">Inserts a “---” rule</span>
        </div>
      )}
    </div>
  );
}

function SectionBody({
  block,
  onChange,
  bodyRef,
}: {
  block: SectionBlock;
  onChange: (next: Block) => void;
  bodyRef: React.RefObject<HTMLTextAreaElement>;
}) {
  return (
    <>
      <details className="pb-edit-label">
        <summary>Edit heading</summary>
        <label className="sr-only" htmlFor={`${block.id}-heading`}>Heading</label>
        <input
          id={`${block.id}-heading`}
          className="input"
          value={block.heading}
          placeholder="Optional — becomes a # heading"
          onChange={(e) => onChange({ ...block, heading: e.target.value })}
        />
      </details>
      <div className="field">
        <label className="sr-only" htmlFor={`${block.id}-body`}>Content</label>
        <textarea
          id={`${block.id}-body`}
          ref={bodyRef}
          className="textarea pb-body-area"
          value={block.body}
          placeholder={PRESET_META[block.preset].placeholder}
          onChange={(e) => onChange({ ...block, body: e.target.value })}
        />
      </div>
    </>
  );
}

function NoteBody({
  block,
  onChange,
  textRef,
}: {
  block: NoteBlock;
  onChange: (next: Block) => void;
  textRef: React.RefObject<HTMLTextAreaElement>;
}) {
  return (
    <div className="field">
      <label htmlFor={`${block.id}-note`}>
        Note <span className="pb-note-tag">private</span>
      </label>
      <textarea
        id={`${block.id}-note`}
        ref={textRef}
        className="textarea pb-body-area"
        value={block.text}
        placeholder="A reminder for yourself — never added to the prompt."
        onChange={(e) => onChange({ ...block, text: e.target.value })}
      />
    </div>
  );
}

function OptionalToggleBody({
  block,
  onChange,
  labelRef,
}: {
  block: OptionalToggleBlock;
  onChange: (next: Block) => void;
  labelRef: React.RefObject<HTMLInputElement>;
}) {
  return (
    <>
      <div className="field">
        <label htmlFor={`${block.id}-label`}>Label</label>
        <input
          id={`${block.id}-label`}
          ref={labelRef}
          className="input"
          value={block.label}
          maxLength={80}
          placeholder="e.g. Include examples"
          onChange={(event) => onChange({ ...block, label: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor={`${block.id}-helper`}>Helper <span className="muted">optional</span></label>
        <input
          id={`${block.id}-helper`}
          className="input"
          value={block.helper ?? ""}
          maxLength={160}
          placeholder="Explain when this choice is useful."
          onChange={(event) => onChange({ ...block, helper: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor={`${block.id}-injected`}>Prompt text when selected</label>
        <textarea
          id={`${block.id}-injected`}
          className="textarea pb-body-area"
          value={block.injectedText}
          maxLength={1000}
          placeholder="Add the exact instruction this choice contributes."
          onChange={(event) => onChange({ ...block, injectedText: event.target.value })}
        />
      </div>
      <label className="inline-check">
        <input
          type="checkbox"
          checked={block.suggestedSelected}
          onChange={(event) => onChange({ ...block, suggestedSelected: event.target.checked })}
        />
        Preselect in Test mode
      </label>
    </>
  );
}

function FormGroupBody({
  block,
  onChange,
  titleRef,
}: {
  block: FormGroupBlock;
  onChange: (next: Block) => void;
  titleRef: React.RefObject<HTMLInputElement>;
}) {
  return (
    <>
      <div className="field">
        <label htmlFor={`${block.id}-title`}>Section title</label>
        <input
          id={`${block.id}-title`}
          ref={titleRef}
          className="input"
          value={block.title}
          maxLength={80}
          placeholder="e.g. About your audience"
          onChange={(event) => onChange({ ...block, title: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor={`${block.id}-description`}>Description <span className="muted">optional</span></label>
        <textarea
          id={`${block.id}-description`}
          className="textarea"
          value={block.description ?? ""}
          maxLength={200}
          rows={2}
          placeholder="A short explanation for this group of questions."
          onChange={(event) => onChange({ ...block, description: event.target.value })}
        />
      </div>
      <p className="helper">The questions immediately below this section stay grouped until the next Prompt content or form section.</p>
    </>
  );
}

function VariableBody({
  block,
  onChange,
  labelRef,
}: {
  block: VariableBlock;
  onChange: (next: Block) => void;
  labelRef: React.RefObject<HTMLInputElement>;
}) {
  const field = block.field;
  const isChoice = field.type === "select" || field.type === "pills";

  const setField = (patch: Partial<Field>) => {
    onChange({ ...block, field: { ...field, ...patch } as Field });
  };

  const setLabel = (label: string) => {
    // Keep the prefix in sync so assembly emits `# {label}` for this input.
    onChange({ ...block, field: { ...field, label, prefix: derivePrefix(label) } as Field });
  };

  const setType = (type: Field["type"]) => {
    const common = {
      id: field.id,
      label: field.label,
      prefix: field.prefix,
      helper: field.helper,
      required: field.required,
    };
    let next: Field;
    if (type === "select" || type === "pills") {
      const options =
        field.type === "select" || field.type === "pills" ? field.options : ["Option A", "Option B"];
      next = { ...common, type, options };
    } else {
      next = { ...common, type };
    }
    onChange({ ...block, field: next });
  };

  const setOptions = (options: string[]) => setField({ options });
  const moveOption = (index: number, direction: -1 | 1) => {
    const options = [...(field.type === "select" || field.type === "pills" ? field.options : [])];
    const target = index + direction;
    if (target < 0 || target >= options.length) return;
    [options[index], options[target]] = [options[target], options[index]];
    setOptions(options);
  };

  return (
    <>
      <div className="pb-var-settings">
        <div className="field">
          <label htmlFor={`${block.id}-label`}>Label</label>
          <input
            id={`${block.id}-label`}
            ref={labelRef}
            className="input"
            value={field.label}
            placeholder="e.g. Audience"
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
        <div className="field pb-type-field">
          <label htmlFor={`${block.id}-type`}>Type</label>
          <select
            id={`${block.id}-type`}
            className="select"
            value={field.type}
            onChange={(e) => setType(e.target.value as Field["type"])}
          >
            <option value="text">Short text</option>
            <option value="textarea">Long text</option>
            <option value="select">Dropdown</option>
            <option value="pills">Choice pills</option>
          </select>
        </div>
      </div>

      {isChoice && (
        <div className="field pb-options-editor">
          <span className="pb-options-label">Options</span>
          {(field.options ?? []).map((option, index) => (
            <div className="pb-option-row" key={index}>
              <input
                className="input"
                value={option}
                maxLength={80}
                aria-label={`Option ${index + 1}`}
                placeholder={`Option ${index + 1}`}
                onChange={(event) => {
                  const next = [...(field.options ?? [])];
                  next[index] = event.target.value;
                  setOptions(next);
                }}
              />
              <button type="button" className="pb-iconbtn" aria-label={`Move option ${index + 1} up`} disabled={index === 0} onClick={() => moveOption(index, -1)}><Icon name="arrow-right" size={14} /></button>
              <button type="button" className="pb-iconbtn" aria-label={`Move option ${index + 1} down`} disabled={index === (field.options?.length ?? 0) - 1} onClick={() => moveOption(index, 1)}><Icon name="arrow-right" size={14} /></button>
              <button type="button" className="pb-iconbtn" aria-label={`Remove option ${index + 1}`} onClick={() => setOptions((field.options ?? []).filter((_, itemIndex) => itemIndex !== index))}><Icon name="x" size={14} /></button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-ghost btn-sm pb-add-option"
            disabled={(field.options?.length ?? 0) >= 12}
            onClick={() => setOptions([...(field.options ?? []), ""])}
          >
            <Icon name="plus" size={14} /> Add option
          </button>
        </div>
      )}

      <details className="pb-var-value">
        <summary>Try a sample answer</summary>
        <FieldControl field={field} value={block.value} onText={(_, value) => onChange({ ...block, value })} />
      </details>
    </>
  );
}

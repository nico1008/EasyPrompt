"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { Icon } from "@/components/Icon";
import { usePopover } from "./usePopover";

const groups = [
  ["Purpose", "Role", "Task", "Audience", "Success criteria"],
  ["Material", "Context", "Input data", "Examples", "References"],
  ["Response", "Instructions", "Constraints", "Tone", "Output format"],
];
const outlines = [
  ["General request", "Role", "Task", "Context", "Output format"],
  ["Code review", "Code to review", "Review criteria", "Constraints", "Findings"],
  ["Compare options", "Decision", "Options", "Trade-offs", "Recommendation"],
];
const formats = [
  ["bold", "Bold", "**"], ["italic", "Italic", "*"], ["code", "Inline code", "`"],
  ["list", "Bullet list", "- "], ["quote", "Quote", "> "], ["brackets", "Code block", "```"],
] as const;

type Edit = { text: string; start: number; end: number };

export function PromptTools({ editor, value, onChange }: {
  editor: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (body: string) => void;
}) {
  const menu = usePopover();
  const opener = useRef<HTMLButtonElement>(null);
  const [undo, setUndo] = useState<{ before: Edit; after: string }>();
  const canUndo = undo && undo.after === value;

  function apply(edit: Edit) {
    flushSync(() => onChange(edit.text));
    editor.current?.focus();
    editor.current?.setSelectionRange(edit.start, edit.end);
  }

  function insert(text: string, format?: typeof formats[number][0]) {
    const field = editor.current;
    if (!field) return;
    let start = field.selectionStart;
    let end = field.selectionEnd;
    const before = { text: value, start, end };
    let replacement: string;
    let offset = 0;
    let length = end - start;
    if (!format) {
      // A section belongs above the selection. Keep the selected material intact.
      const prefix = start && value[start - 1] !== "\n" ? "\n\n" : "";
      replacement = prefix + text;
      offset = replacement.indexOf("\n", prefix.length) + 1;
      end = start;
      length = text.includes("\n\n") ? 0 : length;
    } else if (format === "list" || format === "quote") {
      start = start ? value.lastIndexOf("\n", start - 1) + 1 : 0;
      const lines = value.slice(start, end).split("\n");
      const remove = lines.every(line => line.startsWith(text));
      replacement = lines.map(line => remove ? line.slice(text.length) : text + line).join("\n");
      if (length) length = replacement.length;
      else offset = replacement.length;
    } else {
      const selected = value.slice(start, end);
      const block = format === "brackets";
      const left = block ? (start && value[start - 1] !== "\n" ? "\n" : "") + text + "\n" : text;
      const right = block ? "\n" + text + "\n" : text;
      const unwrap = !block && start >= text.length && value.slice(start - text.length, start) === text && value.startsWith(text, end);
      if (unwrap) {
        start -= text.length;
        end += text.length;
        replacement = selected;
      } else {
        replacement = left + selected + right;
        offset = left.length;
      }
    }
    const after = value.slice(0, start) + replacement + value.slice(end);
    setUndo({before, after});
    menu.setOpen(false);
    apply({text: after, start: start + offset, end: start + offset + length});
  }

  useEffect(() => {
    const field = editor.current;
    if (!field) return;
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (key !== "b" && key !== "i") return;
      event.preventDefault();
      if (key === "b") insert("**", "bold");
      else insert("*", "italic");
    }
    field.addEventListener("keydown", shortcut);
    return () => field.removeEventListener("keydown", shortcut);
  });

  return (
    <div className="pe-tools" role="group" aria-label="Prompt writing tools" ref={menu.ref}
      onKeyDown={event => {
        if (event.key === "Escape" && menu.open) { menu.setOpen(false); opener.current?.focus(); }
      }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) menu.setOpen(false); }}>
      <button type="button" ref={opener} className="pe-trigger" aria-expanded={menu.open} onClick={() => menu.setOpen(!menu.open)}>
        <Icon name="plus" size={16} />Insert<Icon name="chevron" size={14} />
      </button>
      {menu.open && (
        <div className="pe-picker">
          <div className="pe-sections">
            {groups.map(([group, ...labels]) => (
              <div key={group}><strong>{group}</strong>
                {labels.map(label => <button key={label} type="button" onClick={() => insert("# " + label + "\n")}>{label}</button>)}
              </div>
            ))}
          </div>
          <div className="pe-outlines">
            <strong>Full outline</strong>
            {outlines.map(([label, ...sections]) => (
              <button type="button" key={label} onClick={() => insert(sections.map(title => "# " + title + "\n").join("\n\n"))}>
                <Icon name="file" size={14} />{label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="pe-formats">
        {formats.map(([name, label, marker]) => (
          <button type="button" key={name} title={label} aria-label={label}
            onMouseDown={event => event.preventDefault()} onClick={() => insert(marker, name)}>
            <Icon name={name} size={16} />
          </button>
        ))}
      </div>
      <button type="button" className="pe-undo" title="Undo last insertion" aria-label="Undo last insertion"
        disabled={!canUndo} onClick={() => { if (undo) apply(undo.before); setUndo(undefined); }}>
        <Icon name="undo" size={16} />
      </button>
    </div>
  );
}

import type { ChangeEvent } from "react";
import { Icon } from "../Icon";
import "./BuilderTitleField.css";

type BuilderKind = "prompt" | "template" | "workflow";

type BuilderTitleFieldProps = {
  kind: BuilderKind;
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  maxLength?: number;
  className?: string;
};

const labels: Record<BuilderKind, string> = {
  prompt: "Prompt title",
  template: "Template title",
  workflow: "Workflow title",
};

export function BuilderTitleField({
  kind,
  value,
  onValueChange,
  placeholder,
  maxLength = 120,
  className,
}: BuilderTitleFieldProps) {
  const label = labels[kind];
  const classes = ["builder-title-field", `is-${kind}`, className].filter(Boolean).join(" ");

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onValueChange(event.target.value);
  }

  return (
    <label className={classes}>
      <span className="sr-only">{label}</span>
      <Icon name={kind === "template" ? "list" : kind === "prompt" ? "code" : "book"} size={20} />
      <input
        className="builder-title-input"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={label}
        maxLength={maxLength}
        autoComplete="off"
        spellCheck
      />
    </label>
  );
}

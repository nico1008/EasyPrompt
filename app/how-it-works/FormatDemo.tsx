"use client";

import { useState } from "react";
import Link from "next/link";
import { SegmentedCode } from "@/components/CodeWell";
import { Icon } from "@/components/Icon";
import { segmentMarkdown, type Segment } from "@/lib/buildPrompt";
import { copyText } from "@/lib/clipboard";
import { objectMeta } from "@/lib/library/objectMeta";
import { compileTemplate } from "@/lib/templates/compiler";
import type { TemplateDefinition } from "@/lib/templates/model";
import type { ExamplePrompt } from "@/data/prompts";
import type { Workflow, WorkflowStep } from "@/data/workflows";

const options = [
  { type: "template", description: "Fill in a few details for a task you repeat." },
  { type: "prompt", description: "Copy finished instructions and use them right away." },
  { type: "workflow", description: "Follow a sequence of steps for a larger project." },
  { type: "skill", description: "Give your agent reusable instructions from GitHub." },
] as const;

export function FormatDemo({ template, prompt, workflow }: {
  template: TemplateDefinition;
  prompt: Pick<ExamplePrompt, "title" | "body" | "slug">;
  workflow: Pick<Workflow, "title" | "slug"> & { steps: Pick<WorkflowStep, "id" | "title" | "explanation">[] };
}) {
  const [type, setType] = useState<typeof options[number]["type"]>("template");
  const [component, setComponent] = useState("");
  const [step, setStep] = useState(0);
  const compiled = compileTemplate(template, { component });
  const label = objectMeta(type).label;
  const example = type === "template" ? template.metadata : type === "prompt" ? prompt : type === "skill" ? { title: "Frontend Design", slug: "frontend-design" } : workflow;

  return (
    <section className="guide-demo" aria-labelledby="format-title">
      <div className="guide-choice">
        <h2 id="format-title">Choose a starting point</h2>
        <div className="guide-options" role="group" aria-label="Example format">
          {options.map(option => {
            const meta = objectMeta(option.type);
            const selected = type === option.type;
            return (
              <button key={option.type} className={meta.tone} aria-pressed={selected} aria-controls="example-panel"
                onClick={() => setType(option.type)}>
                <span><Icon name={meta.icon} size={16} /></span>
                <strong>{meta.label}</strong>
                <small>{option.description}</small>
                <Icon name="chevron" size={15} />
              </button>
            );
          })}
        </div>
        <p className="guide-mobile-description">{options.find(option => option.type === type)?.description}</p>
      </div>

      <div className="guide-example" id="example-panel">
        <div className="guide-example-title">
          <span>{label} example</span>
          <h3>{type === "template" ? "React component" : example.title}</h3>
        </div>
        {type === "template" && (
          <>
            <div className="guide-field">
              <label htmlFor="guide-component">What component do you need?</label>
              <button onClick={() => setComponent(component ? "" : "A sortable data table")}>
                {component ? "Clear" : "Use example"}
              </button>
              <input id="guide-component" className="input" placeholder="e.g. A searchable dropdown" maxLength={150}
                value={component} onChange={event => setComponent(event.target.value)} />
            </div>
            <PromptPreview key={compiled.text} text={compiled.text} segments={compiled.segments} ready={compiled.actions.can_copy} />
          </>
        )}
        {type === "prompt" && <PromptPreview text={prompt.body} segments={segmentMarkdown(prompt.body)} ready />}
        {type === "workflow" && (
          <div className="guide-steps">
            {workflow.steps.map((item, index) => (
              <div key={item.id}>
                <button aria-expanded={step === index} onClick={() => setStep(index === step ? -1 : index)}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {item.title}
                  <Icon name="chevron" size={14} />
                </button>
                {step === index && <p>{item.explanation}</p>}
              </div>
            ))}
          </div>
        )}
        {type === "skill" && (
          <div className="guide-skill">
            <img src="/art/skills.png" width="480" height="180" alt="" />
            <p>Open Anthropic’s Frontend Design Skill and review its SKILL.md file. Add it to My Library to revisit the latest instructions, or copy the link for a teammate.</p>
            <Link href="/build/skill">Import your own Skill →</Link>
          </div>
        )}
        <div className="guide-links">
          <Link className="btn btn-primary btn-sm" href={"/" + type + "s/" + example.slug}>
            {type === "template" ? "Open blank Template" : "Open " + label} <Icon name="arrow-right" size={15} />
          </Link>
          <Link href={"/" + type + "s"}>Browse {label}s</Link>
        </div>
      </div>
    </section>
  );
}

function PromptPreview({ text, segments, ready }: { text: string; segments: Segment[]; ready: boolean }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  return (
    <div className="guide-code code-well dark">
      <div className="code-bar">
        <span>prompt.md</span>
        <button disabled={!ready} aria-live="polite" onClick={async () => setResult(await copyText(text) ? "copied" : "failed")}>
          <Icon name={result === "copied" ? "check" : "copy"} size={14} />
          {result === "copied" ? "Copied" : "Copy Prompt"}
        </button>
      </div>
      <div tabIndex={0} role="region" aria-label="Prompt preview" className="code-body"><SegmentedCode segments={segments} /></div>
      {result === "failed" && <p role="alert">Select the Prompt above and copy it manually.</p>}
    </div>
  );
}

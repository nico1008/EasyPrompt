import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { getExamplePrompt } from "@/data/prompts";
import { getTemplate } from "@/data/templates";
import { getWorkflow } from "@/data/workflows";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { curatedTemplateDefinition } from "@/lib/templates/adapters";
import { FormatDemo } from "./FormatDemo";
import "./guide.css";

export const metadata: Metadata = {
  title: "How it works",
  description: "Try a Template, copy a ready-to-use Prompt, explore a Workflow or import a Skill. Bring the instructions to your AI tool for free.",
  alternates: { canonical: "/how-it-works" },
};

export default function HowItWorksPage() {
  const template = getTemplate("react-component-scaffold");
  const prompt = getExamplePrompt("react-table-scaffold");
  const workflow = getWorkflow("website-ux-improvement");
  if (!template || !prompt || !workflow) throw new Error("Missing catalog example for How it works.");

  return (
    <main className="guide-page">
      <header className="guide-intro">
        <div>
          <h1>How it works</h1>
          <p>Find instructions for your task, make them your own, then run them in the AI tool you already use.</p>
        </div>
        <picture>
          <source media="(max-width: 600px)" srcSet="/art/guide-compact.png" />
          <img src="/art/guide.png" width="480" height="180" alt="" />
        </picture>
      </header>

      <FormatDemo
        template={curatedTemplateDefinition(template)}
        prompt={{ title: prompt.title, body: prompt.body, slug: prompt.slug }}
        workflow={{ title: workflow.title, slug: workflow.slug,
          steps: workflow.steps.map(({ id, title, explanation }) => ({ id, title, explanation })) }}
      />

      <section className="guide-next">
        <h2>After you copy</h2>
        <div className="guide-destinations">
          <div>
            <div className="guide-providers">
              {["chatgpt", "claude", "gemini"].map(name => (
                <img key={name} src={"/brand/providers/" + name + ".webp"} alt="" width="22" height="22" />
              ))}
            </div>
            <h3>Run the Prompt</h3>
            <p>Paste into ChatGPT, Claude, Gemini or another AI tool. Check the details before sending, then review the response.</p>
          </div>
          <div>
            <Icon name="layers" size={21} />
            <h3>Make it repeatable</h3>
            <p>If only a few details change each time, turn those details into questions in your own Template.</p>
            <Link href="/build/template">Build a Template <Icon name="arrow-right" size={14} /></Link>
          </div>
          {isSupabaseConfigured() && (
            <div>
              <Icon name="library" size={21} />
              <h3>Keep your favorites</h3>
              <p>Bookmark useful finds and organize them by project in My Library with a free account.</p>
              <Link href="/my">Open My Library <Icon name="arrow-right" size={14} /></Link>
            </div>
          )}
        </div>
      </section>

      <div className="guide-free">
        <span>All four formats are free to use.</span>
        <Link href="/pricing">Pricing &amp; optional support <Icon name="arrow-right" size={14} /></Link>
      </div>
    </main>
  );
}

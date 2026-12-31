import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SupportCard } from "@/components/SupportCard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import "./pricing.css";

export const metadata: Metadata = {
  title: "Pricing and optional support",
  description: "Use every EasyPrompt tool for free. Pro is a one-time way to support the author.",
  alternates: { canonical: "/pricing" },
};

const features = [
  ["list", "Fill in Templates", "Turn your answers into a Prompt."],
  ["code", "Copy ready-made Prompts", "Use them as written or customize the text."],
  ["book", "Follow Workflows", "Break a larger project into manageable steps."],
  ["layers", "Build or import", "Use all three editors or import a Skill from GitHub."],
] as const;

export default function PricingPage() {
  const accounts = isSupabaseConfigured();
  const questions = [
    ["Do I need an account?", accounts
      ? "Browse, build and copy without signing in. A free account gives you My Library, where you can organize Favorites and keep your work across devices."
      : "You can browse, build and copy without signing in."],
    ["What changes if I support the author?", "Your contribution helps fund ongoing development. You keep exactly the same features and limits as everyone else."],
    ["Does EasyPrompt include an AI subscription?", "EasyPrompt prepares the instructions. You run them in your preferred AI tool, which has its own plans and usage limits."],
    ["How does the contribution work?", "The link opens a Telegram chat in a new tab. Ask how to make a one-time contribution there. EasyPrompt doesn’t collect your payment details."],
  ];
  return (
    <main className="pricing-page">
      <header className="price-intro">
        <h1>EasyPrompt is <span>free.</span></h1>
        <p>Every tool is included. Support the author only if you’d like to.</p>
      </header>
      <div className="price-layout">
        <section className="price-included" aria-labelledby="included-title">
          <img src="/art/free.png" alt="" width="216" height="140" />
          <h2 id="included-title">Full access</h2>
          <div className="price-amount"><strong>$0</strong> forever</div>
          <ul>
            {features.map(([icon, title, text]) => (
              <li key={title}>
                <span><Icon name={icon} size={16} /></span>
                <div><strong>{title}</strong><p>{text}</p></div>
              </li>
            ))}
          </ul>
          <div className="price-actions">
            <Link href="/templates" className="btn btn-primary">Browse Templates <Icon name="arrow-right" size={16} /></Link>
            <Link href="/how-it-works">How it works</Link>
          </div>
        </section>
        <SupportCard />
      </div>
      <section className="price-questions">
        <h2>Common questions</h2>
        <div>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<Icon name="chevron" size={16} /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}

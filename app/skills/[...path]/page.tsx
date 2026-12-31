import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookmarkButton } from "@/components/BookmarkButton";
import { readSkill } from "@/lib/skills/repo";
import { skillSource } from "@/lib/skills/source";
import { ShareSkill } from "../ShareSkill";
import "../skills.css";

export const metadata: Metadata = {
  title: "Agent Skill",
  robots: { index: false, follow: false },
};

export default async function SkillPage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const key = path.join("/");
  const source = skillSource(key);
  if (!source || source.key !== key) notFound();
  const skill = await readSkill(key);
  return (
    <main className="skills-page skill-detail">
      <Link href="/skills" className="skill-back">← All Skills</Link>
      <article>
        <span className="skill-byline">GitHub · {source.repository}</span>
        <h1>{skill?.title ?? source.title}</h1>
        <p>{skill?.description ?? (skill === null ?
          "No valid SKILL.md found here. Check that the folder is public and includes a Skill name and description." :
          "GitHub is temporarily unavailable. Try again in a moment.")}</p>
        <div className="skill-actions">
          {skill && <BookmarkButton target={{ kind: "skill", key }} />}
          {skill && <ShareSkill href={source.href} />}
          {!skill && <a className="btn btn-ghost btn-sm" href={source.href}>Retry</a>}
        </div>
        <section>
          <h2>Use this Skill</h2>
          <p>Review the instructions and any scripts on GitHub. If you trust the source, follow your agent’s setup guide using the entire Skill folder.</p>
          <a className="btn btn-primary" href={source.github} target="_blank" rel="noopener noreferrer">Open folder on GitHub ↗</a>
        </section>
      </article>
    </main>
  );
}

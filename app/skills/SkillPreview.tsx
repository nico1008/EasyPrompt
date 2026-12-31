import Link from "next/link";
import { Icon } from "@/components/Icon";
import { BookmarkButton } from "@/components/BookmarkButton";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { readSkill } from "@/lib/skills/repo";
import { ANTHROPIC, type skillSource } from "@/lib/skills/source";
import { popularSkill } from "@/lib/skills/popular";
import { skillGroup } from "@/lib/skills/discovery";
import { ShareSkill } from "./ShareSkill";

export async function SkillPreview({ source, importing = false }: {
  source: NonNullable<ReturnType<typeof skillSource>>;
  importing?: boolean;
}) {
  const skill = await readSkill(source.key);
  const officialRepo = source.repository === ANTHROPIC;
  const listing = popularSkill(source.key);
  const Title = importing ? "h2" : "h1";
  if (!skill) return (
    <section className="skill-missing" role="alert">
      <Title>{skill === null ? "Skill not found" : "GitHub didn’t respond"}</Title>
      <p>{skill === null ? "Check that the folder is public and SKILL.md starts with a name and description." :
        "Try again in a moment or review the folder directly on GitHub."}</p>
      <a href={source.github} target="_blank" rel="noopener noreferrer">Check folder ↗</a>
      {!importing && <a href={source.href}>Retry</a>}
    </section>
  );
  return (
    <article className="skill-preview">
      <header>
        <div className="skill-byline">
          <Icon name="folder" size={17} />{officialRepo ? "Anthropic" : listing?.publisher ?? source.repository}
          {(listing || !source.key.includes("/")) && <span> / {skillGroup(source.key)}</span>}
        </div>
        <Title>{skill.title}</Title>
        <p>{skill.description}</p>
        <div className="skill-actions">
          <BookmarkButton target={{ kind: "skill", key: source.key }} />
          <ShareSkill href={source.href} />
          {importing && <Link href={source.href}>Open Skill →</Link>}
          {isSupabaseConfigured() && <Link href="/my?filter=skills" prefetch={false}>My Skills →</Link>}
        </div>
      </header>
      <section>
        <h2>Use this Skill</h2>
        <p>Review the instructions and scripts before installing. Your agent may need the entire folder, including supporting files.</p>
        <a className="skill-source" href={source.file} target="_blank" rel="noopener noreferrer">
          <Icon name="file" size={24} />
          <span><strong>SKILL.md</strong><small>{source.repository} · {source.branch}{source.folder && "/" + source.folder}</small></span>
          <Icon name="external" size={18} />
        </a>
        <div className="skill-actions">
          <a className="btn btn-primary btn-sm" href={source.github} target="_blank" rel="noopener noreferrer">
            Open folder on GitHub <Icon name="external" size={16} />
          </a>
          <ShareSkill href={source.github} source />
        </div>
      </section>
    </article>
  );
}

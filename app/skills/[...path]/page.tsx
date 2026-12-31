import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { skillSource } from "@/lib/skills/source";
import { SkillPreview } from "../SkillPreview";
import "../skills.css";

type Props = { params: Promise<{ path: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const source = skillSource((await params).path.join("/"));
  return { title: source ? source.title + " · Agent Skill" : "Skill", robots: { index: false, follow: false } };
}

export default async function SkillPage({ params }: Props) {
  const key = (await params).path.join("/");
  const source = skillSource(key);
  if (!source || source.key !== key) notFound();
  return (
    <main className="skills-page skill-workspace">
      <nav aria-label="Skill navigation">
        <Link href="/skills">← All Skills</Link>
        <Link href="/build/skill">Import Skill</Link>
      </nav>
      <SkillPreview source={source} />
    </main>
  );
}

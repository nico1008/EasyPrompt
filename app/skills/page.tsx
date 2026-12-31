import type { Metadata } from "next";
import { readCatalog } from "@/lib/skills/repo";
import { SkillsCatalog } from "./SkillsCatalog";
import "./skills.css";

export const metadata: Metadata = {
  title: "Agent Skills",
  description: "Explore Anthropic’s agent Skills or add an existing Skill from GitHub to your library.",
  alternates: { canonical: "/skills" },
};

export default async function SkillsPage() {
  const catalog = await readCatalog();
  return (
    <main className="skills-page">
      <header>
        <h1>Agent Skills</h1>
        <p>Give your AI agent instructions for a specific task. Explore Anthropic’s collection or add a Skill from GitHub.</p>
      </header>
      <SkillsCatalog skills={catalog?.skills ?? []} partial={catalog?.partial ?? true} />
    </main>
  );
}

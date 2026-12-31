import type { Metadata } from "next";
import "@/app/templates/picker.css";
import "./skills.css";
import { readCatalog } from "@/lib/skills/repo";
import { SkillsCatalog } from "./SkillsCatalog";

export const metadata: Metadata = {
  title: "Agent Skills",
  description: "Explore popular agent Skills and Anthropic’s collection or add an existing Skill from GitHub to your library.",
  alternates: { canonical: "/skills" },
};

export default async function SkillsPage() {
  const catalog = await readCatalog();
  return (
    <main className="picker-page skills-page" data-kind="Skills">
      <header className="catalog-banner">
        <div className="catalog-width">
          <div>
            <h1>Skills</h1>
            <p>Give your AI agent a set of instructions it can reuse. Browse popular Skills, explore Anthropic’s collection or import from GitHub.</p>
          </div>
          <picture className="catalog-diagram">
            <source media="(max-width: 760px)" srcSet="/art/skills-compact.png" />
            <img src="/art/skills.png" width="960" height="360" alt="" fetchPriority="high" />
          </picture>
        </div>
      </header>
      <SkillsCatalog skills={catalog.skills} partial={catalog.partial} />
    </main>
  );
}

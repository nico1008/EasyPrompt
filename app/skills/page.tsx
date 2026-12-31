import type { Metadata } from "next";
import "@/app/templates/picker.css";
import "./skills.css";
import { readInstalls } from "@/lib/skills/refresh";
import { orderByInstalls } from "@/lib/skills/installs";
import { readCatalog } from "@/lib/skills/repo";
import { SkillsCatalog } from "./SkillsCatalog";

export const metadata: Metadata = {
  title: "Agent Skills",
  description: "Browse reusable agent Skills or import a Skill from GitHub into your library.",
  alternates: { canonical: "/skills" },
};

export default async function SkillsPage() {
  const [catalog, installs] = await Promise.all([readCatalog(), readInstalls()]);
  return (
    <main className="picker-page skills-page" data-kind="Skills">
      <header className="catalog-banner">
        <div className="catalog-width">
          <div>
            <h1>Skills</h1>
            <p>Give your AI agent instructions it can reuse. Find a Skill by task or import one from GitHub.</p>
          </div>
          <picture className="catalog-diagram">
            <source media="(max-width: 760px)" srcSet="/art/skills-compact.png" />
            <img src="/art/skills.png" width="960" height="360" alt="" fetchPriority="high" />
          </picture>
        </div>
      </header>
      <SkillsCatalog skills={orderByInstalls(catalog.skills, installs)} partial={catalog.partial} popularityAvailable={Boolean(installs)} />
    </main>
  );
}

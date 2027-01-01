import { after } from "next/server";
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

// Bound a cold miss independently of the registry deadline. Keep the fill alive
// after the response so the next visitor can use the completed snapshot.
async function catalogInstalls() {
  const request = readInstalls();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      request,
      new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), 1500); }),
    ]);
    if (!result) after(async () => { await request; });
    return result?.snapshot ?? null;
  } finally {
    clearTimeout(timer);
  }
}

export default async function SkillsPage() {
  const [catalog, installs] = await Promise.all([readCatalog(), catalogInstalls()]);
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

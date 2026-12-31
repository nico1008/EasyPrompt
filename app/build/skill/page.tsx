import type { Metadata } from "next";
import Link from "next/link";
import { skillSource } from "@/lib/skills/source";
import { SkillPreview } from "@/app/skills/SkillPreview";
import { ImportForm } from "./ImportForm";
import "@/app/skills/skills.css";

export const metadata: Metadata = {
  title: "Import Skill from GitHub",
  robots: { index: false, follow: false },
};

export default async function ImportSkillPage({ searchParams }: {
  searchParams: Promise<{ source?: string }>;
}) {
  const { source } = await searchParams;
  const selected = typeof source === "string" ? skillSource(source) : null;
  return (
    <main className="skills-page skill-workspace">
      <nav aria-label="Breadcrumb"><Link href="/build">Build</Link> / Import Skill</nav>
      <header className="skill-import-head">
        <div>
          <h1>Import Skill</h1>
          <p>Preview a public GitHub Skill and add it to My Library. Each visit loads the latest version from GitHub.</p>
        </div>
        <img src="/art/build-skill-compact.png" width="224" height="132" alt="" />
      </header>
      <ImportForm key={selected?.key} initialUrl={selected?.github ?? ""}>
        {selected && <SkillPreview source={selected} importing />}
      </ImportForm>
      <p className="skill-tip"><Link href="/skills">Browse Anthropic’s Skills →</Link></p>
    </main>
  );
}

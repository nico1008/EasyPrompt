import "./skills.css";

export default function SkillsLoading() {
  return <main className="skills-page skill-loading">
    <img src="/art/skill-mark.png" width="92" height="92" alt="" />
    <p role="status">Loading Skills from GitHub…</p>
  </main>;
}

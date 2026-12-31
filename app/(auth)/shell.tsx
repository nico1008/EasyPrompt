import Link from "next/link";
import type { ReactNode } from "react";
import "./auth.css";

const panels = {
  login: ["Pick up where you left off", "Your Templates, Prompts, Workflows and Skills are together in My Library."],
  signup: ["Your own library", "Keep your work private, organize projects and share when you’re ready."],
  forgot: ["Reset by email", "Use the email address you signed up with. The link will let you choose a new password."],
  reset: ["A fresh start", "Use a unique password you can keep in your password manager."],
};

export function AuthShell({ mode, title, subtitle, children }: {
  mode: keyof typeof panels;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const [heading, description] = panels[mode];
  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-content">
          <header className="auth-head">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </header>
          {children}
        </div>
        <aside className="auth-art">
          <img src={`/art/${mode}.png`} width="880" height="720" alt="" />
          <div><strong>{heading}</strong><p>{description}</p></div>
        </aside>
      </section>
    </main>
  );
}

export function NotConfigured() {
  return (
    <main className="auth-page">
      <section className="panel auth-content">
        <h1>Accounts are unavailable</h1>
        <p>You can still build and copy Prompts without an account.</p>
        <Link className="btn btn-primary" href="/templates">Browse Templates</Link>
      </section>
    </main>
  );
}

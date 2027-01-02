import Link from "next/link";
import { BrandIcon } from "@/components/BrandIcon";
import { Icon } from "@/components/Icon";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-row">
          <Link className="brand" href="/">
            <BrandIcon /> EasyPrompt
          </Link>
          <nav className="footer-primary" aria-label="Browse">
            <Link href="/templates">Templates</Link>
            <Link href="/prompts">Prompts</Link>
            <Link href="/workflows">Workflows</Link>
            <Link href="/skills">Skills</Link>
          </nav>
          <a className="footer-top" href="#top">
            Back to top <Icon name="arrow-right" size={14} />
          </a>
        </div>

        <div className="footer-row footer-meta">
          <span>&copy; {new Date().getFullYear()} EasyPrompt</span>
          <nav aria-label="Resources">
            <Link href="/build">Build or import</Link>
            <Link href="/how-it-works">How it works</Link>
            <Link href="/pricing">Support EasyPrompt</Link>
          </nav>
          <nav aria-label="Legal">
            <Link href="/privacy">Privacy policy</Link>
            <Link href="/terms">Terms of service</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

import Link from "next/link";
import { BrandIcon } from "@/components/BrandIcon";
import { Icon } from "@/components/Icon";
import { CATEGORIES } from "@/data/templates";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-row">
          <Link className="brand" href="/">
            <BrandIcon /> EasyPrompt
          </Link>
          <nav className="footer-primary" aria-label="Product">
            <Link href="/templates">Templates</Link>
            <Link href="/prompts">Prompts</Link>
            <Link href="/workflows">Workflows</Link>
            <Link href="/skills">Skills</Link>
            <Link href="/build">Build</Link>
          </nav>
          <a className="footer-top" href="#top">
            Back to top <Icon name="arrow-right" size={14} />
          </a>
        </div>

        <nav className="footer-row footer-topics" aria-label="Template categories">
          <span>Template categories</span>
          <div>
            {CATEGORIES.map((category) => (
              <Link key={category.id} href={`/templates?category=${category.id}`}>
                {category.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="footer-row footer-meta">
          <span>&copy; {new Date().getFullYear()} EasyPrompt</span>
          <nav aria-label="Resources">
            <Link href="/how-it-works">How it works</Link>
            <Link href="/pricing">Pricing &amp; support</Link>
            <Link href="/submit-template">Submit a Template</Link>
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

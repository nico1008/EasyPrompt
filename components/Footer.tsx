import Link from "next/link";
import { BrandIcon } from "@/components/BrandIcon";
import { CATEGORIES } from "@/data/templates";

/* Global footer: category links, product links, and legal links. Built from the
   same system tokens as the app shell. */
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link className="brand" href="/">
            <BrandIcon /> EasyPrompt
          </Link>
          <p>
            Find and customize AI prompts for everyday tasks.
          </p>
        </div>

        <nav className="footer-col" aria-label="Categories">
          <h4>Template categories</h4>
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/templates?category=${c.id}`}>
              {c.label}
            </Link>
          ))}
        </nav>

        <nav className="footer-col" aria-label="Product">
          <h4>Product</h4>
          <Link href="/templates">Templates</Link>
          <Link href="/prompts">Prompts</Link>
          <Link href="/skills">Skills</Link>
          <Link href="/workflows">Workflows</Link>
          <Link href="/build">Build</Link>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/pricing">Pricing &amp; support</Link>
          <Link href="/submit-template">Submit a Template</Link>
        </nav>

        <nav className="footer-col" aria-label="Legal">
          <h4>Legal</h4>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms of service</Link>
        </nav>
      </div>

      <div className="footer-base">
        <span>&copy; {new Date().getFullYear()} EasyPrompt</span>
        <Link href="/">Back to home ↑</Link>
      </div>
    </footer>
  );
}

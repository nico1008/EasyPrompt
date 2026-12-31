import type { Metadata } from "next";
import "../content.css";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "EasyPrompt's privacy policy — what we collect when you use the builder, and what we store when you create an account.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="content-page">
      <div className="content-wrap">
        <div className="page-hero" style={{ textAlign: "left" }}>
          <Eyebrow>Legal</Eyebrow>
          <h1 style={{ marginTop: 12 }}>Privacy policy</h1>
        </div>

        <div className="prose">
          <p className="meta">Last updated December 16, 2026</p>

          <p>
            EasyPrompt is built to need as little of your data as possible. This
            policy explains what we do — and mostly don&apos;t — collect.
          </p>

          <h2>Using EasyPrompt without an account</h2>
          <p>
            You can use the entire prompt builder without signing up. The answers you
            type into a template are assembled in your browser and copied to your
            clipboard — when you&apos;re just building and copying, they are not sent
            to our servers.
          </p>

          <p>
            This tab keeps your current Template answers during the session.
            Save for later and some sign-in flows keep a copy on this device for
            up to 30 days. The editors can also keep unfinished work in this
            browser. You can clear site data in your browser to remove local
            drafts. This also signs you out on this device.
          </p>

          <h2>Usage data</h2>
          <p>
            To count views, copies and clicks to open AI tools, EasyPrompt can
            send the action, public item identifier and a random identifier stored
            in your browser to our server. When usage counting is enabled, the server
            uses that identifier and part of your IP address to create salted hashes
            for duplicate detection. The usage database receives hashes, not the
            original IP address or browser identifier. These events exclude your
            answers and Prompt text.
          </p>
          <p>
            We also use Vercel Web Analytics on production deployments on Vercel
            to understand visits to public pages. We strip query strings and
            fragments from the page URLs sent to Web Analytics. Catalog searches
            can still appear in your browser history and in URLs you share.
          </p>

          <h2>When you create an account</h2>
          <p>
            An account lets you save prompts and build your own templates across
            devices. To provide that, we store some data. We use{" "}
            <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer">
              Supabase
            </a>{" "}
            as our database and authentication provider; your account data is stored
            and processed there on our behalf.
          </p>

          <h2>What we store</h2>
          <ul>
            <li>
              <strong>Your email address:</strong> to identify your account, verify
              it, and let you reset your password.
            </li>
            <li>
              <strong>Your password:</strong> never stored in plain text — it is
              hashed by our authentication provider using industry-standard bcrypt.
            </li>
            <li>
              <strong>Your library</strong> includes Templates, Prompts,
              Workflows and Favorites you keep in your account. For Skills, we keep a reference to a public GitHub folder and retrieve its description from GitHub when you open it. Other people
              can view content you make public, including any personal details
              you include. You can make it private again or delete it. This
              cannot remove copies other people have already made.
            </li>
            <li>
              <strong>Existing Pro codes</strong> are sent to our server for verification.
              Redeeming one in Settings links its hash and plan details to your account.
              The browser stores a token and may retain a previously entered device code.
              Supporting the author through Telegram does not require entering a code here.
            </li>
          </ul>

          <h2>Cookies</h2>
          <p>
            EasyPrompt does not use advertising or cross-site tracking cookies. When
            you sign in we set secure, functional cookies to keep you logged in — that
            is the only thing they do.
          </p>

          <h2>Deleting your data</h2>
          <p>
            You can delete any template or saved prompt at any time. To remove
            everything, delete your account from Settings — this permanently
            deletes your account and all templates and prompts you own.
          </p>

          <h2>Third-party AI tools</h2>
          <p>
            Choosing an AI tool copies the Prompt to your clipboard and offers a link
            to open the tool. The link does not include your Prompt. When you
            paste a Prompt into ChatGPT, Claude, Gemini or another tool,
            that service&apos;s own privacy policy applies. We have no visibility into
            what you do once the prompt leaves your clipboard.
          </p>

          <h2>Children</h2>
          <p>
            EasyPrompt is not directed at children under 13 and we do not knowingly
            collect personal information from them.
          </p>

          <h2>Changes</h2>
          <p>
            If this policy changes, we&apos;ll update the date above. Material changes
            will be noted on this page.
          </p>

          <h2>Contact</h2>
          <p>
            Questions? Email{" "}
            <a href="mailto:hello@easyprompt.app">hello@easyprompt.app</a>.
          </p>
        </div>
      </div>
    </main>
  );
}

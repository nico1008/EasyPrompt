import Link from "next/link";
import Image from "next/image";
import { Source_Serif_4 } from "next/font/google";
import { Icon } from "@/components/Icon";
import { LandingSearch } from "@/components/LandingSearch";
import { featuredEntries, landingCatalog } from "@/lib/browse/landing";
import "./landing.css";

const headlineAccent = Source_Serif_4({ subsets: ["latin"], weight: "500", style: "italic" });

const formats = [
  { title: "Templates", href: "/templates", description: "Fill in a few details to create a custom prompt." },
  { title: "Prompts", href: "/prompts", description: "Copy a ready-to-use prompt into your AI tool." },
  { title: "Workflows", href: "/workflows", description: "Tackle a bigger task with step-by-step guidance." },
];

export default function LandingPage() {
  return (
    <main className="landing">
      <section className="home-hero" aria-labelledby="home-title">
        <Image
          className="home-landscape"
          src="/landing/paper-valley.webp"
          width={2172}
          height={724}
          priority
          unoptimized
          alt=""
        />
        <div className="home-intro">
          <h1 id="home-title">Better prompts, <em className={headlineAccent.className}>faster.</em></h1>
          <p>Find, customize, and copy AI prompts for everyday tasks.</p>
          <LandingSearch entries={landingCatalog} />
          <div className="home-providers">
            <span>Works with</span>
            {["ChatGPT", "Claude", "Gemini"].map((name) => (
              <span key={name}>
                <Image src={`/brand/providers/${name.toLowerCase()}.webp`} width={20} height={20} alt="" unoptimized />
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="home-wrap">
        <nav className="home-formats" aria-label="Browse catalogs">
          {formats.map((format) => (
            <Link key={format.href} href={format.href} className="home-format" data-format={format.title}>
              <div>
                <h2>{format.title}</h2>
                <p>{format.description}</p>
                <Icon name="arrow-right" size={22} />
              </div>
              <span className="home-art" aria-hidden="true" />
            </Link>
          ))}
        </nav>

        <section className="home-featured" aria-labelledby="home-featured-title">
          <h2 id="home-featured-title">Featured picks</h2>
          <div className="home-picks">
            {featuredEntries.map((entry) => (
              <Link key={entry.href} href={entry.href} className="home-pick" data-format={entry.type + "s"}>
                <span className="home-symbol"><Icon name={entry.icon} size={21} /></span>
                <span>{entry.title}</span>
                <small>{entry.type}</small>
                <Icon name="arrow-right" size={18} />
              </Link>
            ))}
          </div>
        </section>

        <section className="home-create">
          <div>
            <h2>Have your own idea?</h2>
            <p>Write a Prompt or turn a task you repeat into a reusable Template.</p>
          </div>
          <Link href="/build" className="btn btn-ghost">
            <Icon name="plus" size={17} /> Build your own
          </Link>
        </section>
      </div>
    </main>
  );
}

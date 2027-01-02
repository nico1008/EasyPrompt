import { SITE } from "@/lib/site";
import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { PremiumProvider } from "@/components/PremiumProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { BackgroundField } from "@/components/BackgroundField";
import { PageAnalytics } from "@/components/PageAnalytics";

const IS_DEV = process.env.VERCEL_ENV === "preview" || process.env.NODE_ENV === "development";
const ENABLE_ANALYTICS = process.env.VERCEL_ENV === "production";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  icons: { icon: IS_DEV ? "/dev-icon.svg" : "/icon.png" },
  ...(IS_DEV && { robots: { index: false, follow: false } }),
  title: {
    default: "EasyPrompt - Reusable prompt workspace",
    template: "%s - EasyPrompt",
  },
  description:
    "Browse reusable AI prompt Templates, ready-to-copy Prompts, guided Workflows, and agent Skills from GitHub.",
  keywords: [
    "AI prompt templates",
    "reusable prompts",
    "ChatGPT prompts",
    "Claude prompts",
    "ready-to-copy prompts",
    "AI workflow prompts",
  ],
  openGraph: {
    type: "website",
    siteName: "EasyPrompt",
    title: "EasyPrompt - Reusable prompt workspace",
    description:
      "Explore Templates, ready-to-use Prompts, guided Workflows, and agent Skills.",
    url: SITE,
  },
  twitter: {
    card: "summary_large_image",
    title: "EasyPrompt - Reusable prompt workspace",
    description:
      "Explore Templates, ready-to-use Prompts, guided Workflows, and agent Skills.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <PremiumProvider />
        <BackgroundField />
        <AuthProvider>
          <Nav showDevBadge={IS_DEV} />
          <div id="main-content" className="site-content" tabIndex={-1}>
            {children}
          </div>
          <Footer />
        </AuthProvider>
        {ENABLE_ANALYTICS && <PageAnalytics />}
      </body>
    </html>
  );
}

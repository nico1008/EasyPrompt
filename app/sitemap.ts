import { SITE } from "@/lib/site";
import type { MetadataRoute } from "next";
import { EXAMPLE_PROMPTS } from "@/data/prompts";
import { TEMPLATES } from "@/data/templates";
import { WORKFLOWS } from "@/data/workflows";


export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/templates`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE}/prompts`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE}/skills`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE}/workflows`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE}/how-it-works`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/pricing`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/submit-template`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const templatePages: MetadataRoute.Sitemap = TEMPLATES.map((t) => ({
    url: `${SITE}/templates/${t.slug}`,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const workflowPages: MetadataRoute.Sitemap = WORKFLOWS.map((workflow) => ({
    url: `${SITE}/workflows/${workflow.slug}`,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  const promptPages: MetadataRoute.Sitemap = EXAMPLE_PROMPTS.map((prompt) => ({
    url: `${SITE}/prompts/${prompt.slug}`,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...staticPages, ...templatePages, ...promptPages, ...workflowPages];
}

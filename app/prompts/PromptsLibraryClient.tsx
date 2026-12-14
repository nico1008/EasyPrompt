"use client";

import { useEffect, useMemo, useState } from "react";
import { EXAMPLE_PROMPTS } from "@/data/prompts";
import { PromptCard } from "@/components/PromptCard";
import { CatalogBrowser } from "@/components/catalog/CatalogBrowser";
import { fetchCountsBatch } from "@/lib/metrics/client";
import type { Counts, CountsRecord } from "@/lib/metrics/map";
import { fetchCommunityPrompts } from "@/lib/community/client";
import type { CommunityCard as CommunityCardModel } from "@/lib/community/map";
import { examplePromptToItem, communityPromptToItem } from "@/lib/browse/map";

function countsRecordToMap(record: CountsRecord): Map<string, Counts> {
  return new Map(Object.entries(record));
}

export function PromptsLibraryClient({
  initialCounts = {},
  initialCommunity = [],
  initialCommunityUses = {},
}: {
  initialCounts?: CountsRecord;
  initialCommunity?: CommunityCardModel[];
  initialCommunityUses?: CountsRecord;
}) {
  const [counts, setCounts] = useState<Map<string, Counts>>(() => countsRecordToMap(initialCounts));
  const [community, setCommunity] = useState<CommunityCardModel[]>(initialCommunity);
  const [communityUses, setCommunityUses] = useState<Map<string, Counts>>(() =>
    countsRecordToMap(initialCommunityUses)
  );
  const [communityError, setCommunityError] = useState(false);
  const [communityRetry, setCommunityRetry] = useState(0);

  // Real "Uses" counts for every example prompt, in one batch RPC.
  useEffect(() => {
    let active = true;
    void fetchCountsBatch(
      "example_prompt",
      EXAMPLE_PROMPTS.map((p) => p.slug)
    ).then((m) => {
      if (active) {
        setCounts(m);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Public community Prompts (+ their Uses), hydrated client-side so the page
  // stays static. Empty-safe when nobody has made one public yet.
  useEffect(() => {
    let active = true;
    setCommunityError(false);
    void fetchCommunityPrompts(24, 0)
      .then(async (cards) => {
        if (!active) return;
        setCommunity(cards);
        if (cards.length) {
          const m = await fetchCountsBatch(
            "user_prompt",
            cards.map((c) => c.slug)
          );
          if (active) setCommunityUses(m);
        }
      })
      .catch(() => {
        if (active) setCommunityError(true);
      });
    return () => {
      active = false;
    };
  }, [communityRetry]);

  // One unified list: curated (house) + public community prompts on par.
  const allItems = useMemo(
    () => [...EXAMPLE_PROMPTS.map(examplePromptToItem), ...community.map(communityPromptToItem)],
    [community]
  );

  function usesFor(origin: "house" | "community", slug: string): number | undefined {
    if (origin === "house") return counts.get(slug)?.uses ?? 0;
    return communityUses.get(slug)?.uses ?? 0;
  }

  return (
    <CatalogBrowser
      kind="Prompts"
      items={allItems}
      onRetry={communityError ? () => setCommunityRetry((value) => value + 1) : undefined}
    >
      {(item) => (
        <PromptCard
          key={item.key}
          item={item}
          uses={usesFor(item.origin, item.slug)}
        />
      )}
    </CatalogBrowser>
  );
}

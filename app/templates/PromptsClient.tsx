"use client";

import { useEffect, useMemo, useState } from "react";
import { TEMPLATES } from "@/data/templates";
import { TemplateCard } from "@/components/TemplateCard";
import { CatalogBrowser } from "@/components/catalog/CatalogBrowser";
import { fetchCountsBatch } from "@/lib/metrics/client";
import type { Counts, CountsRecord } from "@/lib/metrics/map";
import type { Aggregate, AggregateRecord } from "@/lib/ratings/map";
import { fetchCommunityTemplates } from "@/lib/community/client";
import type { CommunityCard as CommunityCardModel } from "@/lib/community/map";
import { fetchCategoryAffinity } from "@/lib/personalization/client";
import { catalogTemplateToItem, communityTemplateToItem } from "@/lib/browse/map";

function countsRecordToMap(record: CountsRecord): Map<string, Counts> {
  return new Map(Object.entries(record));
}

function aggregateRecordToMap(record: AggregateRecord): Map<string, Aggregate> {
  return new Map(Object.entries(record));
}

export function PromptsClient({
  initialCounts = {},
  initialCommunity = [],
  initialCommunityUses = {},
  initialRatings = {},
}: {
  initialCounts?: CountsRecord;
  initialCommunity?: CommunityCardModel[];
  initialCommunityUses?: CountsRecord;
  initialRatings?: AggregateRecord;
}) {
  const [counts, setCounts] = useState<Map<string, Counts>>(() => countsRecordToMap(initialCounts));
  const [community, setCommunity] = useState<CommunityCardModel[]>(initialCommunity);
  const [communityUses, setCommunityUses] = useState<Map<string, Counts>>(() =>
    countsRecordToMap(initialCommunityUses)
  );
  const [communityError, setCommunityError] = useState(false);
  const [communityRetry, setCommunityRetry] = useState(0);
  const [ratings] = useState<Map<string, Aggregate>>(() => aggregateRecordToMap(initialRatings));
  const [affinity, setAffinity] = useState<Map<string, number>>(new Map());

  // Category affinity from the signed-in user's own library (empty when logged out).
  useEffect(() => {
    let active = true;
    void fetchCategoryAffinity().then((m) => {
      if (active) setAffinity(m);
    });
    return () => {
      active = false;
    };
  }, []);

  // Real "Uses" counts for every template, in one batch RPC (no per-card N+1).
  useEffect(() => {
    let active = true;
    void fetchCountsBatch(
      "catalog",
      TEMPLATES.map((t) => t.slug)
    ).then((m) => {
      if (active) {
        setCounts(m);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Public community Templates (+ their Uses), hydrated client-side. Empty-safe.
  useEffect(() => {
    let active = true;
    setCommunityError(false);
    void fetchCommunityTemplates(24, 0)
      .then(async (cards) => {
        if (!active) return;
        setCommunity(cards);
        if (cards.length) {
          const m = await fetchCountsBatch(
            "user_template",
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

  // One unified list: curated (house) + public community templates on par.
  const allItems = useMemo(
    () => [...TEMPLATES.map(catalogTemplateToItem), ...community.map(communityTemplateToItem)],
    [community]
  );

  function usesFor(origin: "house" | "community", slug: string): number | undefined {
    if (origin === "house") return counts.get(slug)?.uses ?? 0;
    return communityUses.get(slug)?.uses ?? 0;
  }

  return (
    <CatalogBrowser
      kind="Templates"
      items={allItems}
      affinity={affinity}
      onRetry={communityError ? () => setCommunityRetry((value) => value + 1) : undefined}
    >
      {(item) => (
        <TemplateCard
          key={item.key}
          item={item}
          uses={usesFor(item.origin, item.slug)}
          rating={item.showRating ? ratings.get(item.slug) : undefined}
        />
      )}
    </CatalogBrowser>
  );
}

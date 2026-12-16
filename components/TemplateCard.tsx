"use client";

import { Icon } from "./Icon";
import { UsesBadge } from "./UsesBadge";
import { CatalogCard } from "./catalog/CatalogCard";
import { useImpression } from "@/lib/metrics/useImpression";
import { displayRating, type Aggregate } from "@/lib/ratings/map";
import type { BrowseTemplateItem } from "@/lib/browse/types";

export function TemplateCard({ item, uses, rating }: {
  item: BrowseTemplateItem;
  uses?: number;
  rating?: Aggregate;
}) {
  const ref = useImpression<HTMLElement>({ kind: item.metricKind, key: item.slug });
  const score = rating && displayRating(rating);
  return (
    <CatalogCard item={item} impression={ref} meta={
      <>
        {item.questionCount !== null && item.requiredCount !== null && (
          <span>{item.requiredCount} required · {item.questionCount - item.requiredCount} optional</span>
        )}
        {score != null && <span><Icon name="star" size={14} /> {score}</span>}
        <UsesBadge target={{ kind: item.metricKind, key: item.slug }} count={uses} managed />
      </>
    }>
      <span className="catalog-action" aria-hidden="true">Use Template <Icon name="arrow-right" size={16} /></span>
    </CatalogCard>
  );
}

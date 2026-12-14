import { Icon } from "./Icon";
import { CatalogCard } from "./catalog/CatalogCard";
import type { BrowseWorkflowItem } from "@/lib/browse/types";

export function WorkflowCard({ item }: { item: BrowseWorkflowItem }) {
  return (
    <CatalogCard item={item} meta={
      <>
        {item.steps !== null && <span><Icon name="list" size={16} /> {item.steps} steps</span>}
        {item.time && <span><Icon name="clock" size={15} /> {item.time}</span>}
      </>
    }>
      <span className="catalog-action" aria-hidden="true">Open <Icon name="arrow-right" size={16} /></span>
    </CatalogCard>
  );
}

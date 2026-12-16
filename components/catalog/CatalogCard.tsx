import Link from "next/link";
import type { ReactNode, Ref } from "react";
import { categoryLabel } from "@/data/templates";
import type { BrowseItem } from "@/lib/browse/types";
import { BookmarkButton } from "../BookmarkButton";
import { CreatorChip } from "../CreatorChip";
import { Icon } from "../Icon";

export function CatalogCard({ item, impression, children, meta }: {
  item: BrowseItem;
  impression?: Ref<HTMLElement>;
  children: ReactNode;
  meta: ReactNode;
}) {
  return (
    <article className="catalog-card" ref={impression}>
      <div className="catalog-card-top">
        <span className="task-icon"><Icon name={item.icon} size={18} /></span>
        <div>
          <h2><Link href={item.href}>{item.title}</Link></h2>
          <div className="catalog-category">
            {item.category ? categoryLabel(item.category) : "Community"}
            {item.popular && <span title="Editor’s pick" role="img" aria-label="Editor’s pick"><Icon name="star" size={13} /></span>}
          </div>
        </div>
        {item.bookmark && <BookmarkButton compact target={item.bookmark} />}
      </div>
      <p>{item.blurb}</p>
      {"mix" in item && item.mix && <div className="catalog-mix">{item.mix}</div>}
      <div className="catalog-card-foot">
        <div className="catalog-meta">
          {item.origin === "community" && (item.creator.kind === "community" && item.creator.author
            ? <CreatorChip creator={item.creator} compact /> : <span>Community</span>)}
          {meta}
        </div>
        {children}
      </div>
    </article>
  );
}

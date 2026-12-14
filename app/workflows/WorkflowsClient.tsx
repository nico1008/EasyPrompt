"use client";

import { useMemo } from "react";
import { CatalogBrowser } from "@/components/catalog/CatalogBrowser";
import { WorkflowCard } from "@/components/WorkflowCard";
import { WORKFLOWS } from "@/data/workflows";
import { communityWorkflowToItem, workflowToItem, type PublicWorkflow } from "@/lib/browse/workflow";

export function WorkflowsClient({ community }: { community: PublicWorkflow[] }) {
  const items = useMemo(() => [
    ...WORKFLOWS.map(workflowToItem), ...community.map(communityWorkflowToItem),
  ], [community]);

  return (
    <CatalogBrowser kind="Workflows" items={items}>
      {(item) => <WorkflowCard key={item.key} item={item} />}
    </CatalogBrowser>
  );
}

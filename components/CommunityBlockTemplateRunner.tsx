import { BlockTemplateRunner } from "@/components/BlockTemplateRunner";
import type { WorkflowReturnContext } from "@/lib/workflows/context";
import type { BlockDoc } from "@/lib/blocks/types";
import type { CommunityAuthor } from "@/lib/community/map";

export function CommunityBlockTemplateRunner({
  slug,
  title,
  workflowContext,
  doc,
  author,
}: {
  slug: string;
  title: string;
  workflowContext?: WorkflowReturnContext | null;
  doc: BlockDoc;
  author: CommunityAuthor | null;
}) {
  return (
    <BlockTemplateRunner
      workflowContext={workflowContext}
      title={title}
      doc={doc}
      fileKey={slug}
      breadcrumbs={[{ href: "/templates", label: "Templates" }, { label: title }]}
      publicContext={{ slug, author }}
    />
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { WorkflowEditor } from "@/components/workflows/WorkflowEditor";
import { getWorkflow } from "@/data/workflows";

export function NewWorkflowClient() {
  const from = useSearchParams().get("from");
  const source = from ? getWorkflow(from) : undefined;
  return <WorkflowEditor key={source?.slug ?? "new"} source={source} />;
}

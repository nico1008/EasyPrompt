import type { WorkflowReturnContext } from "./context";

export const WORKFLOW_QUERY_KEY = "workflow";
export const WORKFLOW_STEP_QUERY_KEY = "step";

export function withWorkflowContext(
  href: string,
  workflowSlug: string,
  stepId: string
): string {
  const [pathname, hash = ""] = href.split("#", 2);
  const [base, query = ""] = pathname.split("?", 2);
  const params = new URLSearchParams(query);
  params.set(workflowSlug.startsWith("/") ? "workflowReturn" : WORKFLOW_QUERY_KEY, workflowSlug);
  params.set(WORKFLOW_STEP_QUERY_KEY, stepId);
  const next = `${base}?${params.toString()}`;
  return hash ? `${next}#${hash}` : next;
}

export function keepWorkflow(href: string, context?: WorkflowReturnContext | null): string {
  return context ? withWorkflowContext(href, context.workflowSlug, context.stepId) : href;
}

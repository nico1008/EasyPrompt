import { getWorkflow } from "@/data/workflows";

export { withWorkflowContext, WORKFLOW_QUERY_KEY, WORKFLOW_STEP_QUERY_KEY } from "./links";

export type WorkflowReturnContext = {
  workflowSlug: string;
  workflowTitle: string;
  stepId: string;
  stepTitle: string;
  stepNumber: number | null;
  stepCount: number | null;
  returnHref: string;
};

export function resolveWorkflowContext(
  workflowSlug: string | undefined,
  stepId: string | undefined,
  workflowReturn?: string
): WorkflowReturnContext | null {
  if (
    typeof workflowReturn === "string" &&
    typeof stepId === "string" &&
    /^[a-zA-Z0-9_-]+$/.test(stepId) &&
    (/^\/w\/[a-zA-Z0-9_-]+$/.test(workflowReturn) || /^\/my\/workflows\/[0-9a-f-]{36}$/i.test(workflowReturn))
  ) {
    return {
      workflowSlug: workflowReturn,
      workflowTitle: "Workflow",
      stepId,
      stepTitle: "Linked content",
      stepNumber: null,
      stepCount: null,
      returnHref: `${workflowReturn}#step-${stepId}`,
    };
  }
  if (!workflowSlug || !stepId) return null;
  const workflow = getWorkflow(workflowSlug);
  if (!workflow) return null;
  const stepNumber = workflow.steps.findIndex((step) => step.id === stepId);
  if (stepNumber < 0) return null;
  const step = workflow.steps[stepNumber];
  return {
    workflowSlug: workflow.slug,
    workflowTitle: workflow.title,
    stepId: step.id,
    stepTitle: step.title,
    stepNumber: stepNumber + 1,
    stepCount: workflow.steps.length,
    returnHref: `/workflows/${workflow.slug}#step-${step.id}`,
  };
}

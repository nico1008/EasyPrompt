import { Suspense } from "react";
import { PageLoading } from "@/components/PageLoading";
import { NewWorkflowClient } from "./NewWorkflowClient";
import "../../workflows/workflows.css";

export const metadata = { title: "New Workflow", robots: { index: false, follow: false } };

export default function NewWorkflowPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading Workflow editor" />}>
      <NewWorkflowClient />
    </Suspense>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/ComingSoon";
import { Workflow } from "lucide-react";
export const Route = createFileRoute("/_app/automation")({
  component: () => <ComingSoon icon={Workflow} title="Automation" desc="Drag-and-drop workflow builder with triggers and AI conditions." />,
});

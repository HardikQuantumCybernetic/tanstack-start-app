import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/ComingSoon";
import { Bot } from "lucide-react";
export const Route = createFileRoute("/_app/agents")({
  component: () => <ComingSoon icon={Bot} title="AI Agents" desc="Specialized agents for email, SEO, docs, calendar, slides & more." />,
});

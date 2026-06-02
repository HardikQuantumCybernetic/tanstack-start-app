import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/ComingSoon";
import { FolderOpen } from "lucide-react";
export const Route = createFileRoute("/_app/files")({
  component: () => <ComingSoon icon={FolderOpen} title="Files" desc="Drive integration, AI file analysis & PDF summarization." />,
});

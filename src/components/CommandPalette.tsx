import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
} from "@/components/ui/command";
import {
  LayoutDashboard, Sparkles, Mail, Calendar, FileText, Sheet as SheetIcon,
  Search, Send, MessageCircle, Workflow, Bot, FolderOpen, Settings, Shield, Moon, Sun, LogOut, Sunrise,
} from "lucide-react";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

const pages = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/assistant", icon: Sparkles, label: "AI Assistant" },
  { to: "/gmail", icon: Mail, label: "Gmail" },
  { to: "/calendar", icon: Calendar, label: "Calendar" },
  { to: "/docs", icon: FileText, label: "Docs" },
  { to: "/sheets", icon: SheetIcon, label: "Sheets" },
  { to: "/seo", icon: Search, label: "SEO" },
  { to: "/resend", icon: Send, label: "Resend" },
  { to: "/telegram", icon: MessageCircle, label: "Telegram" },
  { to: "/automation", icon: Workflow, label: "Automation" },
  { to: "/agents", icon: Bot, label: "AI Agents" },
  { to: "/files", icon: FolderOpen, label: "Files" },
  
  { to: "/settings", icon: Settings, label: "Settings" },
];

const aiActions = [
  { to: "/dashboard", icon: Sunrise, label: "Open Daily Briefing", keywords: "morning summary" },
  { to: "/assistant", icon: Sparkles, label: "Ask AI anything", keywords: "chat gpt gemini" },
  { to: "/gmail", icon: Mail, label: "Triage my inbox", keywords: "email summarize" },
  { to: "/calendar", icon: Calendar, label: "Quick-add an event", keywords: "schedule meeting" },
  { to: "/seo", icon: Search, label: "Run SEO audit", keywords: "analytics" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { resolved, setTheme } = useTheme();
  const { isAdmin, signOut } = useAuth();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (to: string) => {
    setOpen(false);
    navigate({ to });
  };

  const visiblePages = isAdmin
    ? [...pages, { to: "/admin", icon: Shield, label: "Admin" }]
    : pages;

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search pages, run AI actions, or jump anywhere…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        <CommandGroup heading="AI quick actions">
          {aiActions.map((a) => (
            <CommandItem key={a.label} value={`${a.label} ${a.keywords}`} onSelect={() => go(a.to)}>
              <a.icon className="size-4 mr-2" />
              {a.label}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Pages">
          {visiblePages.map((p) => (
            <CommandItem key={p.to} value={p.label} onSelect={() => go(p.to)}>
              <p.icon className="size-4 mr-2" />
              {p.label}
              <span className="ml-auto text-[10px] text-muted-foreground">{p.to}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Workspace">
          <CommandItem
            value="toggle theme dark light mode"
            onSelect={() => {
              setTheme(resolved === "dark" ? "light" : "dark");
              setOpen(false);
            }}
          >
            {resolved === "dark" ? <Sun className="size-4 mr-2" /> : <Moon className="size-4 mr-2" />}
            Toggle {resolved === "dark" ? "light" : "dark"} mode
          </CommandItem>
          <CommandItem
            value="logout sign out"
            onSelect={async () => {
              setOpen(false);
              await signOut();
              toast.success("Signed out");
              navigate({ to: "/login" });
            }}
          >
            <LogOut className="size-4 mr-2" />
            Sign out
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

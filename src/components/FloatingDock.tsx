import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard, Sparkles, Mail, Calendar, FileText, Sheet as SheetIcon,
  Search, Send, MessageCircle, Workflow, Bot, FolderOpen, Settings, Shield, Moon, Sun, LogOut, MoreHorizontal,
  FileType2,
} from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const nav = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/assistant", icon: Sparkles, label: "AI Assistant" },
  { to: "/gmail", icon: Mail, label: "Gmail" },
  { to: "/calendar", icon: Calendar, label: "Calendar" },
  { to: "/docs", icon: FileText, label: "Docs" },
  { to: "/sheets", icon: SheetIcon, label: "Sheets" },
  { to: "/exports", icon: FileType2, label: "Exports" },
  { to: "/seo", icon: Search, label: "SEO" },
  { to: "/resend", icon: Send, label: "Resend" },
  { to: "/telegram", icon: MessageCircle, label: "Telegram" },
  { to: "/automation", icon: Workflow, label: "Automation" },
  { to: "/agents", icon: Bot, label: "AI Agents" },
  { to: "/files", icon: FolderOpen, label: "Files" },
  
  { to: "/settings", icon: Settings, label: "Settings" },
  { to: "/admin", icon: Shield, label: "Admin" },
];

// Top 4 mobile tabs (most-used). "More" sheet exposes the rest.
const mobilePrimary = ["/dashboard", "/assistant", "/gmail", "/calendar"];

export function FloatingDock() {
  const { location } = useRouterState();
  const { resolved, setTheme } = useTheme();
  const { isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const visibleNav = nav.filter((n) => n.to !== "/admin" || isAdmin);
  const mobileTabs = visibleNav.filter((n) => mobilePrimary.includes(n.to));
  const moreItems = visibleNav.filter((n) => !mobilePrimary.includes(n.to));

  const handleLogout = async () => {
    await signOut();
    toast.success("Signed out");
    navigate({ to: "/login" });
  };

  const isActive = (to: string) =>
    location.pathname === to || location.pathname.startsWith(to + "/");

  return (
    <>
      {/* Desktop: vertical floating dock */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="fixed left-4 top-1/2 -translate-y-1/2 z-40 hidden md:flex"
      >
        <div className="glass rounded-3xl p-2 shadow-elegant flex flex-col gap-1 max-h-[90vh] overflow-y-auto scrollbar-none">
          {visibleNav.map(({ to, icon: Icon, label }) => (
            <Link key={to} to={to} className="group relative flex items-center shrink-0" title={label}>
              <div
                className={`relative size-11 rounded-2xl flex items-center justify-center transition-all ${
                  isActive(to)
                    ? "bg-hero-gradient text-white shadow-glow"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
              >
                <Icon className="size-5" />
              </div>
              <span className="pointer-events-none absolute left-14 px-3 py-1.5 rounded-lg glass text-xs font-medium whitespace-nowrap opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
                {label}
              </span>
            </Link>
          ))}
          <div className="h-px w-auto bg-border my-1 self-stretch" />
          <button
            onClick={() => setTheme(resolved === "dark" ? "light" : "dark")}
            className="size-11 rounded-2xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-all"
            title="Toggle theme"
          >
            {resolved === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
          <button
            onClick={handleLogout}
            className="size-11 rounded-2xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-accent transition-all"
            title="Logout"
          >
            <LogOut className="size-5" />
          </button>
        </div>
      </motion.aside>

      {/* Mobile: 5-slot bottom tab bar with safe-area + More sheet */}
      <motion.nav
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-3 mb-3 glass rounded-2xl shadow-elegant grid grid-cols-5 gap-1 p-1.5">
          {mobileTabs.map(({ to, icon: Icon, label }) => {
            const active = isActive(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl transition ${
                  active ? "bg-hero-gradient text-white shadow-glow" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="size-5" />
                <span className="text-[10px] font-medium leading-none truncate max-w-full px-1">
                  {label}
                </span>
              </Link>
            );
          })}

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button className="flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl text-muted-foreground hover:text-foreground transition">
                <MoreHorizontal className="size-5" />
                <span className="text-[10px] font-medium leading-none">More</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl max-h-[80vh] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>All tools</SheetTitle>
              </SheetHeader>
              <div className="grid grid-cols-4 gap-3 mt-4">
                {moreItems.map(({ to, icon: Icon, label }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setOpen(false)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-2xl transition ${
                      isActive(to) ? "bg-hero-gradient text-white shadow-glow" : "bg-muted/40 hover:bg-accent"
                    }`}
                  >
                    <Icon className="size-5" />
                    <span className="text-[11px] font-medium text-center leading-tight">{label}</span>
                  </Link>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 mt-6 pb-4">
                <button
                  onClick={() => {
                    setTheme(resolved === "dark" ? "light" : "dark");
                    setOpen(false);
                  }}
                  className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-muted/40 hover:bg-accent transition text-sm font-medium"
                >
                  {resolved === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  {resolved === "dark" ? "Light mode" : "Dark mode"}
                </button>
                <button
                  onClick={() => {
                    setOpen(false);
                    handleLogout();
                  }}
                  className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-muted/40 hover:bg-destructive hover:text-destructive-foreground transition text-sm font-medium"
                >
                  <LogOut className="size-4" />
                  Logout
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </motion.nav>
    </>
  );
}

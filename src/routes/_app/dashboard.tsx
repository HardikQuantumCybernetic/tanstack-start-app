import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Sparkles, Mail, Calendar, FileText, MessageCircle, TrendingUp, Activity, Zap, RefreshCw, Sunrise } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { getDailyBriefing } from "@/lib/briefing.functions";

export const Route = createFileRoute("/_app/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard · Hardik AI" }] }),
});

const stats = [
  { label: "AI Actions Today", value: "127", icon: Sparkles, trend: "+24%" },
  { label: "Emails Processed", value: "48", icon: Mail, trend: "+12%" },
  { label: "Automations Active", value: "9", icon: Zap, trend: "+2" },
  { label: "Tasks Completed", value: "31", icon: Activity, trend: "+18%" },
];

const quickActions = [
  { icon: Mail, label: "Summarize Inbox", color: "from-blue-500 to-cyan-500", to: "/gmail" },
  { icon: Calendar, label: "Plan My Day", color: "from-violet-500 to-purple-500", to: "/calendar" },
  { icon: FileText, label: "Generate Notes", color: "from-pink-500 to-rose-500", to: "/docs" },
  { icon: MessageCircle, label: "Telegram Digest", color: "from-emerald-500 to-teal-500", to: "/telegram" },
  { icon: TrendingUp, label: "SEO Report", color: "from-amber-500 to-orange-500", to: "/seo" },
  { icon: Sparkles, label: "Ask AI", color: "from-indigo-500 to-blue-500", to: "/assistant" },
];

function renderMarkdown(text: string) {
  // ultra-light markdown: **bold** and headings; preserve newlines
  const html = text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/^### (.+)$/gm, '<h4 class="font-semibold mt-3 mb-1">$1</h4>')
    .replace(/^## (.+)$/gm, '<h3 class="font-semibold text-foreground mt-4 mb-2">$1</h3>')
    .replace(/^# (.+)$/gm, '<h2 class="text-lg font-semibold mt-4 mb-2">$1</h2>')
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/\n{2,}/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
  return { __html: html };
}

function Dashboard() {
  const { profile, user } = useAuth();
  const name = profile?.display_name ?? user?.email?.split("@")[0] ?? "there";
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const brief = useServerFn(getDailyBriefing);
  const briefing = useMutation({ mutationFn: () => brief() });

  useEffect(() => {
    briefing.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="text-sm text-muted-foreground">{greet}, {name}</p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mt-1">Your workspace at a glance</h1>
        </div>
        <kbd className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg glass text-xs text-muted-foreground">
          Press <span className="font-mono font-semibold text-foreground">⌘K</span> to jump anywhere
        </kbd>
      </motion.div>

      {/* Daily Briefing */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-3xl p-5 md:p-6 relative overflow-hidden"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
              <Sunrise className="size-5 text-white" />
            </div>
            <div>
              <h2 className="font-semibold">Daily Briefing</h2>
              <p className="text-xs text-muted-foreground">
                {briefing.data
                  ? `${briefing.data.counts.emails} emails · ${briefing.data.counts.events} events`
                  : "AI-generated from your Gmail + Calendar"}
              </p>
            </div>
          </div>
          <button
            onClick={() => briefing.mutate()}
            disabled={briefing.isPending}
            className="size-9 rounded-xl hover:bg-accent grid place-items-center text-muted-foreground disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw className={`size-4 ${briefing.isPending ? "animate-spin" : ""}`} />
          </button>
        </div>

        {briefing.isPending && !briefing.data && (
          <div className="space-y-2">
            <div className="h-3 rounded bg-muted/60 animate-pulse w-2/3" />
            <div className="h-3 rounded bg-muted/60 animate-pulse w-full" />
            <div className="h-3 rounded bg-muted/60 animate-pulse w-4/5" />
          </div>
        )}
        {briefing.isError && (
          <p className="text-sm text-destructive">
            Couldn't generate briefing. {(briefing.error as Error)?.message ?? ""}
          </p>
        )}
        {briefing.data && (
          <div
            className="text-sm leading-relaxed text-muted-foreground prose-tight"
            dangerouslySetInnerHTML={renderMarkdown(briefing.data.briefing)}
          />
        )}
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass rounded-2xl p-5 hover:shadow-glow transition"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="size-9 rounded-xl bg-hero-gradient grid place-items-center shadow-glow">
                <s.icon className="size-4 text-white" />
              </div>
              <span className="text-xs font-medium text-emerald-500">{s.trend}</span>
            </div>
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="glass rounded-3xl p-6 lg:col-span-2">
          <h2 className="font-semibold mb-4">Quick AI Actions</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {quickActions.map((a) => (
              <a
                href={a.to}
                key={a.label}
                className="flex items-center gap-3 p-4 rounded-2xl bg-muted/40 hover:bg-accent transition text-left group"
              >
                <div className={`size-10 rounded-xl bg-gradient-to-br ${a.color} grid place-items-center shadow-md group-hover:scale-110 transition`}>
                  <a.icon className="size-5 text-white" />
                </div>
                <span className="text-sm font-medium">{a.label}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="glass rounded-3xl p-6">
          <h2 className="font-semibold mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {[
              { t: "Sent Telegram digest", time: "2m ago" },
              { t: "Summarized 12 emails", time: "1h ago" },
              { t: "Generated study notes", time: "3h ago" },
              { t: "Created weekly calendar", time: "6h ago" },
            ].map((a) => (
              <div key={a.t} className="flex items-start gap-3 p-3 rounded-xl hover:bg-accent transition">
                <div className="size-2 mt-2 rounded-full bg-hero-gradient" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{a.t}</p>
                  <p className="text-xs text-muted-foreground">{a.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

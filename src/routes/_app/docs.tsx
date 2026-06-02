import { createFileRoute } from "@tanstack/react-router";
import { FileText, Sparkles, Loader2, RefreshCw, Trash2, Copy, Download, BookOpen, NotebookPen, FileBarChart } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { generateDoc } from "@/lib/docs.functions";

export const Route = createFileRoute("/_app/docs")({
  component: DocsPage,
  head: () => ({
    meta: [
      { title: "Docs · Hardik AI" },
      { name: "description", content: "Generate AI-powered reports, study notes, and study guides on any topic." },
    ],
  }),
});

type Doc = {
  id: string;
  title: string;
  kind: "report" | "notes" | "study";
  topic: string;
  content: string;
  created_at: string;
};

type Kind = "report" | "notes" | "study";

const KIND_META: Record<Kind, { label: string; icon: typeof FileBarChart; desc: string }> = {
  report: { label: "Report", icon: FileBarChart, desc: "Structured executive report" },
  notes: { label: "Notes", icon: NotebookPen, desc: "Concise scannable notes" },
  study: { label: "Study Guide", icon: BookOpen, desc: "Full study guide with practice Qs" },
};

function renderMarkdown(md: string) {
  // Very small markdown -> HTML for headings/bold/lists/code. Safe-ish (escape first).
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let html = esc(md);
  html = html.replace(/^### (.*)$/gm, '<h3 class="text-base font-semibold mt-4 mb-2">$1</h3>');
  html = html.replace(/^## (.*)$/gm, '<h2 class="text-lg font-semibold mt-5 mb-2">$1</h2>');
  html = html.replace(/^# (.*)$/gm, '<h1 class="text-xl font-bold mt-2 mb-3">$1</h1>');
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-muted text-xs">$1</code>');
  html = html.replace(/^(\s*)-\s+(.*)$/gm, '$1<li class="ml-5 list-disc">$2</li>');
  html = html.replace(/^(\s*)\d+\.\s+(.*)$/gm, '$1<li class="ml-5 list-decimal">$2</li>');
  html = html.replace(/\n\n+/g, '</p><p class="my-2 leading-relaxed">');
  return `<p class="my-2 leading-relaxed">${html}</p>`;
}

function DocsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const gen = useServerFn(generateDoc);

  const [topic, setTopic] = useState("");
  const [kind, setKind] = useState<Kind>("report");
  const [title, setTitle] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const { data: docs = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["docs", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("docs")
        .select("id, title, kind, topic, content, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Doc[];
    },
  });

  const active = docs.find((d) => d.id === activeId) ?? docs[0];

  const genMut = useMutation({
    mutationFn: async () => {
      const res: any = await gen({ data: { topic, kind, title: title || undefined } });
      if (!res?.ok) throw new Error(res?.error ?? "Failed");
      if (!user?.id) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("docs")
        .insert({
          user_id: user.id,
          title: res.title,
          kind,
          topic,
          content: res.content,
        })
        .select("id, title, kind, topic, content, created_at")
        .single();
      if (error) throw error;
      return data as Doc;
    },
    onSuccess: (doc) => {
      toast.success(`Created "${doc.title}"`);
      setTopic("");
      setTitle("");
      setActiveId(doc.id);
      qc.invalidateQueries({ queryKey: ["docs", user?.id] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Generation failed"),
  });

  const delMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("docs").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      toast.success("Deleted");
      if (activeId === id) setActiveId(null);
      qc.invalidateQueries({ queryKey: ["docs", user?.id] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Delete failed"),
  });

  const copyDoc = async () => {
    if (!active) return;
    await navigator.clipboard.writeText(active.content);
    toast.success("Copied markdown");
  };

  const downloadDoc = () => {
    if (!active) return;
    const blob = new Blob([active.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${active.title.replace(/[^a-z0-9-_]+/gi, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="size-11 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <FileText className="size-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Docs</h1>
          <p className="text-xs text-muted-foreground">AI-generated reports, notes &amp; study materials</p>
        </div>
        <button
          onClick={() => refetch()}
          className="ml-auto inline-flex items-center gap-2 px-3 py-2 rounded-xl glass text-sm hover:bg-accent transition"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* Composer */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <h3 className="font-semibold">Generate a new doc</h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(KIND_META) as Kind[]).map((k) => {
            const M = KIND_META[k];
            const Icon = M.icon;
            const sel = kind === k;
            return (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`p-3 rounded-2xl text-left transition border ${sel ? "bg-primary/10 border-primary/40" : "bg-muted/40 border-transparent hover:bg-muted/60"}`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`size-4 ${sel ? "text-primary" : "text-muted-foreground"}`} />
                  <span className="text-sm font-medium">{M.label}</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">{M.desc}</p>
              </button>
            );
          })}
        </div>

        <input
          placeholder="Optional title (auto-generated if blank)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          className="w-full px-4 py-2.5 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40"
        />
        <textarea
          placeholder={`Describe your topic in a few sentences. e.g. "Quarterly report on AI agent adoption in mid-market SaaS, focus on pricing models and ROI."`}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          rows={4}
          maxLength={2000}
          className="w-full px-4 py-2.5 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40 resize-y"
        />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>⌘/Ctrl + Enter to generate</span>
          <span>{topic.length}/2000</span>
        </div>
        <button
          onClick={() => genMut.mutate()}
          disabled={genMut.isPending || topic.trim().length < 3}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && topic.trim()) genMut.mutate();
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-hero-gradient text-white text-sm font-medium shadow-glow disabled:opacity-60"
        >
          {genMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          Generate with AI
        </button>
      </motion.div>

      {/* Library + viewer */}
      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        <div className="glass rounded-3xl p-3 h-fit">
          <div className="px-2 pb-2 text-xs uppercase tracking-wide text-muted-foreground font-semibold">
            Library · {docs.length}
          </div>
          {isLoading ? (
            <p className="text-sm text-muted-foreground p-3">Loading…</p>
          ) : docs.length === 0 ? (
            <p className="text-sm text-muted-foreground p-3">No docs yet. Generate your first one above.</p>
          ) : (
            <ul className="space-y-1">
              {docs.map((d) => {
                const Icon = KIND_META[d.kind]?.icon ?? FileText;
                const sel = active?.id === d.id;
                return (
                  <li key={d.id}>
                    <button
                      onClick={() => setActiveId(d.id)}
                      className={`w-full text-left p-2.5 rounded-2xl transition flex items-start gap-2 ${sel ? "bg-primary/10" : "hover:bg-muted/60"}`}
                    >
                      <Icon className={`size-4 mt-0.5 shrink-0 ${sel ? "text-primary" : "text-muted-foreground"}`} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">{d.title}</div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {KIND_META[d.kind]?.label} · {new Date(d.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="glass rounded-3xl p-6 min-h-[400px]">
          {!active ? (
            <div className="h-full grid place-items-center text-sm text-muted-foreground">
              Select or generate a doc to view it here.
            </div>
          ) : (
            <article>
              <header className="flex items-start gap-3 flex-wrap pb-4 mb-4 border-b border-border/40">
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-semibold">{active.title}</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    {KIND_META[active.kind]?.label} · {new Date(active.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={copyDoc} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg glass hover:bg-accent transition">
                    <Copy className="size-3.5" /> Copy
                  </button>
                  <button onClick={downloadDoc} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg glass hover:bg-accent transition">
                    <Download className="size-3.5" /> .md
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Delete this doc?")) delMut.mutate(active.id);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition"
                  >
                    <Trash2 className="size-3.5" /> Delete
                  </button>
                </div>
              </header>
              <div
                className="prose-sm max-w-none text-sm"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(active.content) }}
              />
            </article>
          )}
        </div>
      </div>
    </div>
  );
}

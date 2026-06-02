import { createFileRoute } from "@tanstack/react-router";
import { Sheet as SheetIcon, Sparkles, Loader2, RefreshCw, Trash2, Download } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { generateSheet } from "@/lib/sheets.functions";

export const Route = createFileRoute("/_app/sheets")({
  component: SheetsPage,
  head: () => ({
    meta: [
      { title: "Sheets · Hardik AI" },
      { name: "description", content: "AI-generated spreadsheets, formulas and analytics." },
    ],
  }),
});

type Column = { key: string; label: string; type?: string };
type Sheet = {
  id: string;
  title: string;
  topic: string;
  columns: Column[];
  rows: Record<string, any>[];
  notes: string;
  created_at: string;
};

function toCsv(cols: Column[], rows: Record<string, any>[]) {
  const esc = (v: any) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = cols.map((c) => esc(c.label)).join(",");
  const body = rows.map((r) => cols.map((c) => esc(r[c.key])).join(",")).join("\n");
  return `${head}\n${body}`;
}

function SheetsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const gen = useServerFn(generateSheet);

  const [topic, setTopic] = useState("");
  const [title, setTitle] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const { data: sheets = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["sheets", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sheets")
        .select("id, title, topic, columns, rows, notes, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Sheet[];
    },
  });

  const active = sheets.find((s) => s.id === activeId) ?? sheets[0];

  const genMut = useMutation({
    mutationFn: async () => {
      const res: any = await gen({ data: { topic, title: title || undefined } });
      if (!res?.ok) throw new Error(res?.error ?? "Failed");
      if (!user?.id) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("sheets")
        .insert({
          user_id: user.id,
          title: res.title,
          topic,
          columns: res.columns,
          rows: res.rows,
          notes: res.notes,
        })
        .select("id, title, topic, columns, rows, notes, created_at")
        .single();
      if (error) throw error;
      return data as unknown as Sheet;
    },
    onSuccess: (s) => {
      toast.success(`Created "${s.title}"`);
      setTopic("");
      setTitle("");
      setActiveId(s.id);
      qc.invalidateQueries({ queryKey: ["sheets", user?.id] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Generation failed"),
  });

  const delMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sheets").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      toast.success("Deleted");
      if (activeId === id) setActiveId(null);
      qc.invalidateQueries({ queryKey: ["sheets", user?.id] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Delete failed"),
  });

  const downloadCsv = () => {
    if (!active) return;
    const csv = toCsv(active.columns, active.rows);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${active.title.replace(/[^a-z0-9-_]+/gi, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="size-11 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <SheetIcon className="size-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Sheets</h1>
          <p className="text-xs text-muted-foreground">AI-generated spreadsheets, formulas &amp; analytics</p>
        </div>
        <button
          onClick={() => refetch()}
          className="ml-auto inline-flex items-center gap-2 px-3 py-2 rounded-xl glass text-sm hover:bg-accent transition"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <h3 className="font-semibold">Generate a spreadsheet</h3>
        </div>
        <input
          placeholder="Optional title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          className="w-full px-4 py-2.5 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40"
        />
        <textarea
          placeholder='e.g. "Monthly SaaS budget tracker with categories, planned vs actual, and a variance formula"'
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          rows={4}
          maxLength={2000}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && topic.trim()) genMut.mutate();
          }}
          className="w-full px-4 py-2.5 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40 resize-y"
        />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>⌘/Ctrl + Enter to generate</span>
          <span>{topic.length}/2000</span>
        </div>
        <button
          onClick={() => genMut.mutate()}
          disabled={genMut.isPending || topic.trim().length < 3}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-hero-gradient text-white text-sm font-medium shadow-glow disabled:opacity-60"
        >
          {genMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          Generate with AI
        </button>
      </motion.div>

      <div className="grid lg:grid-cols-[260px_1fr] gap-6">
        <div className="glass rounded-3xl p-3 h-fit">
          <div className="px-2 pb-2 text-xs uppercase tracking-wide text-muted-foreground font-semibold">
            Library · {sheets.length}
          </div>
          {isLoading ? (
            <p className="text-sm text-muted-foreground p-3">Loading…</p>
          ) : sheets.length === 0 ? (
            <p className="text-sm text-muted-foreground p-3">No sheets yet.</p>
          ) : (
            <ul className="space-y-1">
              {sheets.map((s) => {
                const sel = active?.id === s.id;
                return (
                  <li key={s.id}>
                    <button
                      onClick={() => setActiveId(s.id)}
                      className={`w-full text-left p-2.5 rounded-2xl transition flex items-start gap-2 ${sel ? "bg-primary/10" : "hover:bg-muted/60"}`}
                    >
                      <SheetIcon className={`size-4 mt-0.5 shrink-0 ${sel ? "text-primary" : "text-muted-foreground"}`} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">{s.title}</div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {s.columns?.length ?? 0} cols · {s.rows?.length ?? 0} rows
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="glass rounded-3xl p-4 min-h-[400px] overflow-hidden">
          {!active ? (
            <div className="h-full grid place-items-center text-sm text-muted-foreground">
              Generate or select a sheet to view it.
            </div>
          ) : (
            <div className="space-y-4">
              <header className="flex items-start gap-3 flex-wrap pb-3 border-b border-border/40">
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-semibold truncate">{active.title}</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(active.created_at).toLocaleString()} · {active.rows?.length ?? 0} rows
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={downloadCsv} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg glass hover:bg-accent transition">
                    <Download className="size-3.5" /> .csv
                  </button>
                  <button
                    onClick={() => { if (confirm("Delete this sheet?")) delMut.mutate(active.id); }}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition"
                  >
                    <Trash2 className="size-3.5" /> Delete
                  </button>
                </div>
              </header>

              <div className="overflow-x-auto rounded-2xl border border-border/40">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wide text-muted-foreground font-semibold w-10">#</th>
                      {active.columns?.map((c) => (
                        <th key={c.key} className="px-3 py-2 text-left text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
                          {c.label}
                          {c.type && c.type !== "text" && (
                            <span className="ml-1 text-[9px] text-primary/70 normal-case font-medium">{c.type}</span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {active.rows?.map((row, i) => (
                      <tr key={i} className="border-t border-border/40 hover:bg-muted/30">
                        <td className="px-3 py-2 text-muted-foreground text-xs">{i + 1}</td>
                        {active.columns?.map((c) => (
                          <td key={c.key} className="px-3 py-2 align-top">
                            {String(row[c.key] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {active.notes && (
                <div className="rounded-2xl bg-muted/40 p-4 text-sm">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground font-semibold mb-1">Notes</div>
                  <p className="leading-relaxed whitespace-pre-wrap">{active.notes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

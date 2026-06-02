import { createFileRoute } from "@tanstack/react-router";
import { Search, Sparkles, Loader2, CheckCircle2, AlertTriangle, Globe } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { auditSite } from "@/lib/seo.functions";
import { motion } from "framer-motion";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/seo")({
  component: SEO,
  head: () => ({ meta: [{ title: "SEO Audit · Hardik AI" }] }),
});

function SEO() {
  const run = useServerFn(auditSite);
  const [url, setUrl] = useState("");

  const m = useMutation({
    mutationFn: (u: string) => run({ data: { url: u } }),
    onError: (e: any) => toast.error(e?.message ?? "Audit failed"),
  });

  const a = m.data?.audit;
  const ai = m.data?.ai;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="size-11 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <Search className="size-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">SEO Audit</h1>
          <p className="text-xs text-muted-foreground">On-page audit + AI recommendations</p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (url.trim()) m.mutate(url);
        }}
        className="glass rounded-3xl p-2 flex items-center gap-2 shadow-elegant"
      >
        <Globe className="size-4 ml-3 text-muted-foreground" />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter a URL (e.g. example.com)"
          className="flex-1 bg-transparent outline-none text-sm px-2 py-2"
        />
        <button
          type="submit"
          disabled={m.isPending || !url.trim()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-hero-gradient text-white text-sm font-medium shadow-glow disabled:opacity-60"
        >
          {m.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          Audit
        </button>
      </form>

      {m.data?.error && (
        <div className="glass rounded-2xl p-4 text-sm text-destructive flex items-center gap-2">
          <AlertTriangle className="size-4" /> {m.data.error}
        </div>
      )}

      {a && (
        <div className="grid lg:grid-cols-[1fr_1.2fr] gap-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5 space-y-3">
            <h3 className="font-semibold flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" /> On-page signals</h3>
            <Row label="Title" value={a.title || "—"} />
            <Row label="Description" value={a.desc || "—"} />
            <Row label="Canonical" value={a.canonical || "—"} />
            <Row label="Viewport" value={a.viewport || "—"} />
            <Row label="OG Title" value={a.ogTitle || "—"} />
            <Row label="OG Image" value={a.ogImage || "—"} />
            <div className="grid grid-cols-2 gap-2 pt-3">
              <Stat label="Words" value={a.wordCount} />
              <Stat label="Links" value={a.linkCount} />
              <Stat label="H1" value={a.h1Count} warn={a.h1Count !== 1} />
              <Stat label="H2" value={a.h2Count} />
              <Stat label="Images" value={a.imgCount} />
              <Stat label="Missing alt" value={a.imgsMissingAlt} warn={a.imgsMissingAlt > 0} />
            </div>
            <Row label="JSON-LD" value={a.hasJsonLd ? "Present" : "Missing"} />
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5">
            <h3 className="font-semibold flex items-center gap-2 mb-3"><Sparkles className="size-4 text-primary" /> AI Recommendations</h3>
            {ai ? (
              <div className="prose prose-sm max-w-none dark:prose-invert text-sm whitespace-pre-wrap leading-relaxed">{ai}</div>
            ) : (
              <p className="text-sm text-muted-foreground">No AI output.</p>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-sm">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="truncate">{value}</div>
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className={`rounded-xl p-3 ${warn ? "bg-amber-500/10 text-amber-600" : "bg-muted/50"}`}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}

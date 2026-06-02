import { createFileRoute } from "@tanstack/react-router";
import { FileType2, Presentation, Sparkles, Loader2, ExternalLink, Download, FileText } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { createGoogleDoc, createGoogleSlides } from "@/lib/exports.functions";

export const Route = createFileRoute("/_app/exports")({
  component: ExportsPage,
  head: () => ({
    meta: [
      { title: "Exports · Hardik AI" },
      { name: "description", content: "Generate .docx and .pptx files directly in Hardik's Google Docs & Slides from a topic and description." },
    ],
  }),
});

type Kind = "doc" | "slides";

type Result =
  | { kind: "doc"; title: string; url: string; downloadUrl: string }
  | { kind: "slides"; title: string; url: string; downloadUrl: string; slideCount: number };

function ExportsPage() {
  const [kind, setKind] = useState<Kind>("doc");
  const [topic, setTopic] = useState("");
  const [description, setDescription] = useState("");
  const [results, setResults] = useState<Result[]>([]);

  const docFn = useServerFn(createGoogleDoc);
  const slidesFn = useServerFn(createGoogleSlides);

  const mut = useMutation({
    mutationFn: async () => {
      if (kind === "doc") {
        const res: any = await docFn({ data: { topic, description } });
        if (!res?.ok) throw new Error(res?.error ?? "Failed");
        return { kind: "doc", title: res.title, url: res.url, downloadUrl: res.downloadUrl } as Result;
      } else {
        const res: any = await slidesFn({ data: { topic, description } });
        if (!res?.ok) throw new Error(res?.error ?? "Failed");
        return { kind: "slides", title: res.title, url: res.url, downloadUrl: res.downloadUrl, slideCount: res.slideCount } as Result;
      }
    },
    onSuccess: (r) => {
      toast.success(`${r.kind === "doc" ? "Doc" : "Deck"} created: ${r.title}`);
      setResults((prev) => [r, ...prev]);
      setTopic("");
      setDescription("");
    },
    onError: (e: any) => toast.error(e?.message ?? "Generation failed"),
  });

  const KindBtn = ({ value, icon: Icon, label, desc }: { value: Kind; icon: typeof FileType2; label: string; desc: string }) => {
    const sel = kind === value;
    return (
      <button
        onClick={() => setKind(value)}
        className={`p-4 rounded-2xl text-left transition border ${sel ? "bg-primary/10 border-primary/40" : "bg-muted/40 border-transparent hover:bg-muted/60"}`}
      >
        <div className="flex items-center gap-2">
          <Icon className={`size-4 ${sel ? "text-primary" : "text-muted-foreground"}`} />
          <span className="text-sm font-medium">{label}</span>
        </div>
        <p className="text-[11px] text-muted-foreground mt-1">{desc}</p>
      </button>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="size-11 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <FileType2 className="size-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Exports</h1>
          <p className="text-xs text-muted-foreground">Generate .docx & .pptx in Hardik's Google account</p>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <KindBtn value="doc" icon={FileText} label=".docx — Google Doc" desc="Structured document, downloadable as Word" />
          <KindBtn value="slides" icon={Presentation} label=".pptx — Google Slides" desc="6–10 slide deck, downloadable as PowerPoint" />
        </div>

        <input
          placeholder="Topic (e.g. Q3 marketing strategy for SaaS)"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          maxLength={300}
          className="w-full px-4 py-2.5 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40"
        />
        <textarea
          placeholder="Describe what should be inside — audience, key points, tone, length…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
          maxLength={4000}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && topic.trim() && description.trim()) mut.mutate();
          }}
          className="w-full px-4 py-2.5 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40 resize-y"
        />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>⌘/Ctrl + Enter to generate</span>
          <span>{description.length}/4000</span>
        </div>
        <button
          onClick={() => mut.mutate()}
          disabled={mut.isPending || topic.trim().length < 3 || description.trim().length < 3}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-hero-gradient text-white text-sm font-medium shadow-glow disabled:opacity-60"
        >
          {mut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          Generate {kind === "doc" ? "Doc" : "Slides"}
        </button>
      </motion.div>

      <div className="glass rounded-3xl p-5">
        <h3 className="font-semibold mb-4">Recently created</h3>
        {results.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing yet. Generate your first file above — it appears in Hardik's Google Drive.</p>
        ) : (
          <ul className="space-y-2">
            {results.map((r, idx) => {
              const Icon = r.kind === "doc" ? FileText : Presentation;
              return (
                <li key={idx} className="p-3 rounded-2xl bg-muted/40 flex items-start gap-3">
                  <div className="size-9 rounded-xl bg-primary/10 grid place-items-center shrink-0">
                    <Icon className="size-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{r.title}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {r.kind === "doc" ? "Google Doc (.docx)" : `Google Slides · ${r.slideCount} slides (.pptx)`}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg glass hover:bg-accent transition">
                      <ExternalLink className="size-3.5" /> Open
                    </a>
                    <a href={r.downloadUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition">
                      <Download className="size-3.5" /> {r.kind === "doc" ? ".docx" : ".pptx"}
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

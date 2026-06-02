import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle, Bot, Clock, Newspaper, Send, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { triggerHnDigest, listHnRuns } from "@/lib/hn-digest.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/telegram")({
  component: Telegram,
  head: () => ({ meta: [{ title: "Telegram · Hardik AI" }] }),
});

function Telegram() {
  const qc = useQueryClient();
  const fetchRuns = useServerFn(listHnRuns);
  const trigger = useServerFn(triggerHnDigest);

  const { data, isLoading } = useQuery({
    queryKey: ["hn-runs"],
    queryFn: () => fetchRuns(),
    refetchInterval: 15000,
  });

  const sendNow = useMutation({
    mutationFn: () => trigger(),
    onSuccess: (res: any) => {
      if (res?.ok) toast.success(`Digest sent — ${res.count ?? 0} articles`);
      else toast.error(`Failed: ${res?.error ?? "unknown"}`);
      qc.invalidateQueries({ queryKey: ["hn-runs"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to send"),
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="size-11 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <MessageCircle className="size-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Telegram</h1>
          <p className="text-xs text-muted-foreground">Bot: @hard307hardik</p>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-6">
        <div className="flex items-start gap-4">
          <div className="size-12 rounded-2xl bg-gradient-to-br from-orange-500 to-pink-500 grid place-items-center shadow-glow">
            <Newspaper className="size-6 text-white" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold">Hacker News Daily Digest</h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-medium">Live</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Top 20 Hacker News articles with AI summaries — delivered daily at <strong>13:30 UTC</strong>.
            </p>
            <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1.5"><Clock className="size-3.5" /> 13:30 UTC daily</span>
              <span className="flex items-center gap-1.5"><Bot className="size-3.5" /> Gemini summaries</span>
              <span className="flex items-center gap-1.5">⚡ 100% free</span>
            </div>
          </div>
          <button
            onClick={() => sendNow.mutate()}
            disabled={sendNow.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-hero-gradient text-white text-sm font-medium shadow-glow disabled:opacity-60 hover:opacity-90 transition"
          >
            {sendNow.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            Send now
          </button>
        </div>
      </motion.div>

      <div className="glass rounded-3xl p-6">
        <h3 className="font-semibold mb-4">Recent runs</h3>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !data?.runs?.length ? (
          <p className="text-sm text-muted-foreground">No runs yet. The first scheduled delivery will appear here after 13:30 UTC, or hit "Send now".</p>
        ) : (
          <ul className="space-y-2">
            {data.runs.map((r: any) => (
              <li key={r.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/40 text-sm">
                {r.status === "success" ? (
                  <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                ) : (
                  <XCircle className="size-4 text-destructive shrink-0" />
                )}
                <span className="font-mono text-xs">{new Date(r.run_at).toLocaleString()}</span>
                <span className="text-muted-foreground">·</span>
                <span>{r.articles_sent} articles</span>
                {r.error && <span className="text-destructive text-xs truncate ml-auto">{r.error}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="glass rounded-3xl p-6">
        <h3 className="font-semibold mb-4">Other Telegram Capabilities</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {["Send messages", "AI chatbot mode", "Broadcast updates", "Workflow triggers", "Daily reminders", "SEO alerts"].map((c) => (
            <div key={c} className="px-4 py-3 rounded-xl bg-muted/40 text-sm">{c}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

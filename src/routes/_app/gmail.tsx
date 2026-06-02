import { createFileRoute } from "@tanstack/react-router";
import { Mail, Sparkles, RefreshCw, Send, Loader2, Inbox, Wand2 } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { listInbox, triageInbox, sendEmail, draftReplies } from "@/lib/gmail.functions";
import { toast } from "sonner";
import { motion } from "framer-motion";

export const Route = createFileRoute("/_app/gmail")({
  component: Gmail,
  head: () => ({ meta: [{ title: "Gmail · Hardik AI" }] }),
});

type Msg = { id: string; from: string; subject: string; snippet: string; date: string; unread: boolean };
type Triage = { id: string; category: string; priority: number; reply: string };
type Draft = { tone: string; body: string };

const CAT_COLOR: Record<string, string> = {
  Urgent: "bg-red-500/15 text-red-500",
  Action: "bg-amber-500/15 text-amber-600",
  FYI: "bg-blue-500/15 text-blue-500",
  Promo: "bg-purple-500/15 text-purple-500",
  Social: "bg-emerald-500/15 text-emerald-500",
};

function parseEmail(from: string) {
  const m = from.match(/<([^>]+)>/);
  return m?.[1] ?? from.trim();
}

function Gmail() {
  const fetchInbox = useServerFn(listInbox);
  const triage = useServerFn(triageInbox);
  const send = useServerFn(sendEmail);
  const draft = useServerFn(draftReplies);
  const [triageMap, setTriageMap] = useState<Record<string, Triage>>({});
  const [draftMap, setDraftMap] = useState<Record<string, Draft[]>>({});
  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [compose, setCompose] = useState({ to: "", subject: "", body: "" });

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["gmail-inbox"],
    queryFn: () => fetchInbox({ data: { max: 100 } }),
  });

  const messages = (data?.messages ?? []) as Msg[];

  const triageMut = useMutation({
    mutationFn: () =>
      triage({
        data: {
          messages: messages.map((m) => ({ id: m.id, from: m.from, subject: m.subject, snippet: m.snippet })),
        },
      }),
    onSuccess: (res: any) => {
      if (res?.error) return toast.error(res.error);
      const map: Record<string, Triage> = {};
      (res.items as Triage[]).forEach((i) => (map[i.id] = i));
      setTriageMap(map);
      toast.success(`Triaged ${res.items.length} emails`);
    },
    onError: (e: any) => toast.error(e?.message ?? "Triage failed"),
  });

  const sendMut = useMutation({
    mutationFn: () => send({ data: compose }),
    onSuccess: (res: any) => {
      if (res?.ok) {
        toast.success("Sent!");
        setCompose({ to: "", subject: "", body: "" });
      } else toast.error(res?.error ?? "Send failed");
    },
    onError: (e: any) => toast.error(e?.message ?? "Send failed"),
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="size-11 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <Mail className="size-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Gmail</h1>
          <p className="text-xs text-muted-foreground">Inbox · AI triage · Quick send</p>
        </div>
        <div className="ml-auto flex gap-2">
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl glass text-sm hover:bg-accent transition"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            onClick={() => triageMut.mutate()}
            disabled={triageMut.isPending || messages.length === 0}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-hero-gradient text-white text-sm font-medium shadow-glow disabled:opacity-60"
          >
            {triageMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            AI Triage
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-4">
          <div className="flex items-center gap-2 px-2 pb-3 text-sm text-muted-foreground">
            <Inbox className="size-4" /> Inbox · {messages.length}
          </div>
          {isLoading ? (
            <p className="text-sm text-muted-foreground p-4">Loading inbox…</p>
          ) : data?.error ? (
            <p className="text-sm text-destructive p-4">{data.error}</p>
          ) : messages.length === 0 ? (
            <p className="text-sm text-muted-foreground p-4">No messages.</p>
          ) : (
            <ul className="space-y-2">
              {messages.map((m) => {
                const t = triageMap[m.id];
                return (
                  <li key={m.id} className="p-3 rounded-2xl bg-muted/40 hover:bg-muted/60 transition">
                    <div className="flex items-start gap-3">
                      <div className={`size-2 rounded-full mt-2 ${m.unread ? "bg-primary" : "bg-transparent"}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium truncate">{m.from}</span>
                          {t && (
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${CAT_COLOR[t.category] ?? "bg-muted"}`}>
                              {t.category} · P{t.priority}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground ml-auto shrink-0">
                            {new Date(m.date).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="text-sm font-medium truncate mt-0.5">{m.subject || "(no subject)"}</div>
                        <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{m.snippet}</div>
                        {t?.reply && (
                          <div className="text-xs mt-2 p-2 rounded-lg bg-primary/5 border border-primary/10">
                            <span className="font-medium text-primary">Suggested reply: </span>
                            {t.reply}
                          </div>
                        )}
                        <div className="mt-2 flex items-center gap-2 flex-wrap">
                          <button
                            onClick={async () => {
                              setDraftingId(m.id);
                              try {
                                const res: any = await draft({ data: { from: m.from, subject: m.subject, snippet: m.snippet } });
                                if (res?.error) toast.error(res.error);
                                else setDraftMap((prev) => ({ ...prev, [m.id]: res.drafts }));
                              } catch (e: any) {
                                toast.error(e?.message ?? "Draft failed");
                              } finally {
                                setDraftingId(null);
                              }
                            }}
                            disabled={draftingId === m.id}
                            className="inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition disabled:opacity-60"
                          >
                            {draftingId === m.id ? <Loader2 className="size-3 animate-spin" /> : <Wand2 className="size-3" />}
                            Draft replies
                          </button>
                        </div>
                        {draftMap[m.id]?.length ? (
                          <div className="mt-2 grid gap-2">
                            {draftMap[m.id].map((d, i) => (
                              <button
                                key={i}
                                onClick={() => {
                                  setCompose({
                                    to: parseEmail(m.from),
                                    subject: m.subject.toLowerCase().startsWith("re:") ? m.subject : `Re: ${m.subject}`,
                                    body: d.body,
                                  });
                                  toast.success(`Loaded "${d.tone}" draft into Compose`);
                                }}
                                className="text-left text-xs p-2 rounded-lg bg-muted/60 hover:bg-muted transition border border-border/40"
                              >
                                <div className="font-semibold text-primary mb-1">{d.tone}</div>
                                <div className="text-muted-foreground line-clamp-3">{d.body}</div>
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5 h-fit sticky top-6">
          <h3 className="font-semibold mb-3 flex items-center gap-2"><Send className="size-4" /> Compose</h3>
          <div className="space-y-2">
            <input
              type="email"
              placeholder="To"
              value={compose.to}
              onChange={(e) => setCompose({ ...compose, to: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40"
            />
            <input
              placeholder="Subject"
              value={compose.subject}
              onChange={(e) => setCompose({ ...compose, subject: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40"
            />
            <textarea
              placeholder="Write your message…"
              rows={6}
              value={compose.body}
              onChange={(e) => setCompose({ ...compose, body: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40 resize-none"
            />
            <button
              onClick={() => sendMut.mutate()}
              disabled={sendMut.isPending || !compose.to || !compose.subject || !compose.body}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-hero-gradient text-white text-sm font-medium shadow-glow disabled:opacity-60"
            >
              {sendMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Send
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

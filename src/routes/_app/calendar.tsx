import { createFileRoute } from "@tanstack/react-router";
import { Calendar as CalendarIcon, Sparkles, RefreshCw, Loader2, MapPin, Clock, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listEvents, createEventFromText } from "@/lib/calendar.functions";
import { toast } from "sonner";
import { motion } from "framer-motion";

export const Route = createFileRoute("/_app/calendar")({
  component: CalendarPage,
  head: () => ({ meta: [{ title: "Calendar · Hardik AI" }] }),
});

type Evt = {
  id: string; summary: string; description: string; location: string;
  start: string; end: string; htmlLink: string; allDay: boolean;
};

function fmt(dt: string, allDay: boolean) {
  if (!dt) return "";
  const d = new Date(dt);
  if (allDay) return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  return d.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function groupByDay(events: Evt[]) {
  const out: Record<string, Evt[]> = {};
  for (const e of events) {
    const key = new Date(e.start).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    (out[key] ??= []).push(e);
  }
  return out;
}

function CalendarPage() {
  const qc = useQueryClient();
  const fetchEvents = useServerFn(listEvents);
  const createEvt = useServerFn(createEventFromText);
  const [text, setText] = useState("");

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["gcal-events"],
    queryFn: () => fetchEvents({ data: { days: 14 } }),
  });

  const events = (data?.events ?? []) as Evt[];
  const grouped = groupByDay(events);

  const mut = useMutation({
    mutationFn: () => createEvt({ data: { text } }),
    onSuccess: (res: any) => {
      if (res?.ok) {
        toast.success(`Created: ${res.event.summary}`);
        setText("");
        qc.invalidateQueries({ queryKey: ["gcal-events"] });
      } else toast.error(res?.error ?? "Failed");
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="size-11 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <CalendarIcon className="size-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Calendar</h1>
          <p className="text-xs text-muted-foreground">Upcoming events · AI quick-add</p>
        </div>
        <button
          onClick={() => refetch()}
          className="ml-auto inline-flex items-center gap-2 px-3 py-2 rounded-xl glass text-sm hover:bg-accent transition"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="size-4 text-primary" />
          <h3 className="font-semibold">AI Quick-add</h3>
        </div>
        <div className="flex gap-2 flex-wrap">
          <textarea
            placeholder='e.g. "Dentist tomorrow at 3pm for 30 min" or "Team standup Mon 10am" — write up to a few sentences with attendees, location, agenda…'
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim()) mut.mutate();
            }}
            rows={3}
            maxLength={2000}
            className="flex-1 min-w-[240px] px-4 py-2.5 rounded-xl bg-muted/40 text-sm outline-none focus:ring-2 ring-primary/40 resize-y"
          />
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending || !text.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-hero-gradient text-white text-sm font-medium shadow-glow disabled:opacity-60"
          >
            {mut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            Create
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>⌘/Ctrl + Enter to create</span>
          <span>{text.length}/2000</span>
        </div>
      </motion.div>

      <div className="glass rounded-3xl p-5">
        <h3 className="font-semibold mb-4">Next 14 days</h3>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading events…</p>
        ) : data?.error ? (
          <p className="text-sm text-destructive">{data.error}</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground">No upcoming events.</p>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([day, evts]) => (
              <div key={day}>
                <div className="text-xs uppercase tracking-wide text-muted-foreground font-semibold mb-2">{day}</div>
                <ul className="space-y-2">
                  {evts.map((e) => (
                    <li key={e.id} className="p-3 rounded-2xl bg-muted/40 hover:bg-muted/60 transition">
                      <div className="flex items-start gap-3">
                        <div className="size-9 rounded-xl bg-primary/10 grid place-items-center shrink-0">
                          <CalendarIcon className="size-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{e.summary}</span>
                            {e.htmlLink && (
                              <a href={e.htmlLink} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary">
                                <ExternalLink className="size-3.5" />
                              </a>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 flex-wrap">
                            <span className="inline-flex items-center gap-1"><Clock className="size-3" />{fmt(e.start, e.allDay)}</span>
                            {e.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{e.location}</span>}
                          </div>
                          {e.description && <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{e.description}</p>}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { createServerFn } from "@tanstack/react-start";

const GM = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const GC = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";

async function getGmailLines(lov: string, gm: string): Promise<string[]> {
  try {
    const h = { Authorization: `Bearer ${lov}`, "X-Connection-Api-Key": gm };
    const lr = await fetch(`${GM}/users/me/messages?maxResults=8&labelIds=INBOX`, { headers: h });
    if (!lr.ok) return [];
    const list = (await lr.json()) as { messages?: { id: string }[] };
    const ids = (list.messages ?? []).slice(0, 8).map((m) => m.id);
    const msgs = await Promise.all(
      ids.map(async (id) => {
        const r = await fetch(
          `${GM}/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`,
          { headers: h },
        );
        if (!r.ok) return null;
        const m = (await r.json()) as {
          snippet: string;
          labelIds?: string[];
          payload?: { headers?: { name: string; value: string }[] };
        };
        const find = (n: string) =>
          m.payload?.headers?.find((x) => x.name.toLowerCase() === n.toLowerCase())?.value ?? "";
        return `- [${m.labelIds?.includes("UNREAD") ? "UNREAD" : "READ"}] ${find("From")} — ${find("Subject")}: ${m.snippet.slice(0, 120)}`;
      }),
    );
    return msgs.filter(Boolean) as string[];
  } catch {
    return [];
  }
}

async function getCalendarLines(lov: string, gc: string): Promise<string[]> {
  try {
    const h = { Authorization: `Bearer ${lov}`, "X-Connection-Api-Key": gc };
    const now = new Date();
    const end = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const p = new URLSearchParams({
      timeMin: now.toISOString(),
      timeMax: end.toISOString(),
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "10",
    });
    const r = await fetch(`${GC}/calendars/primary/events?${p}`, { headers: h });
    if (!r.ok) return [];
    const j = (await r.json()) as {
      items?: Array<{ summary?: string; start?: { dateTime?: string; date?: string }; location?: string }>;
    };
    return (j.items ?? []).map((e) => {
      const when = e.start?.dateTime ?? e.start?.date ?? "";
      return `- ${when} — ${e.summary ?? "(untitled)"}${e.location ? ` @ ${e.location}` : ""}`;
    });
  } catch {
    return [];
  }
}

export const getDailyBriefing = createServerFn({ method: "POST" }).handler(async () => {
  const lov = process.env.LOVABLE_API_KEY;
  const gm = process.env.GOOGLE_MAIL_API_KEY;
  const gc = process.env.GOOGLE_CALENDAR_API_KEY;
  if (!lov) throw new Error("LOVABLE_API_KEY not configured");

  // Fetch Gmail + Calendar in parallel
  const [mailLines, calLines] = await Promise.all([
    gm ? getGmailLines(lov, gm) : Promise.resolve([]),
    gc ? getCalendarLines(lov, gc) : Promise.resolve([]),
  ]);

  const ctx = [
    mailLines.length ? `## Recent Inbox\n${mailLines.join("\n")}` : "## Inbox\n(no data)",
    calLines.length ? `## Next 48h Calendar\n${calLines.join("\n")}` : "## Calendar\n(nothing scheduled)",
  ].join("\n\n");

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${lov}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        {
          role: "system",
          content:
            "You are Hardik AI's morning briefing. Produce a crisp, friendly daily briefing in markdown with three sections: **Priority Inbox** (top 3 emails that need attention), **Today & Tomorrow** (key events with times), and **Focus** (1–2 sentences suggesting what to tackle first). Keep it under 180 words. Skip empty sections.",
        },
        { role: "user", content: ctx },
      ],
    }),
  });

  if (!res.ok) throw new Error(`AI gateway error [${res.status}]`);
  const json = (await res.json()) as { choices: Array<{ message: { content: string } }> };
  return {
    briefing: json.choices[0]?.message?.content ?? "",
    counts: { emails: mailLines.length, events: calLines.length },
    generatedAt: new Date().toISOString(),
  };
});

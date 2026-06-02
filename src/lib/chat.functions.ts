import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const MessageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().min(1).max(20000),
});

const InputSchema = z.object({
  messages: z.array(MessageSchema).min(1).max(50),
  useContext: z.boolean().optional().default(false),
});

const GM = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const GC = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";

async function fetchGmail(lov: string, gm: string): Promise<string> {
  try {
    const h = { Authorization: `Bearer ${lov}`, "X-Connection-Api-Key": gm };
    const lr = await fetch(`${GM}/users/me/messages?maxResults=10&labelIds=INBOX`, { headers: h });
    if (!lr.ok) return "";
    const list = (await lr.json()) as { messages?: { id: string }[] };
    const ids = (list.messages ?? []).slice(0, 10).map((m) => m.id);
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
    const lines = msgs.filter(Boolean) as string[];
    return lines.length ? `## Recent Inbox (last ${lines.length})\n${lines.join("\n")}` : "";
  } catch {
    return "";
  }
}

async function fetchCalendar(lov: string, gc: string): Promise<string> {
  try {
    const h = { Authorization: `Bearer ${lov}`, "X-Connection-Api-Key": gc };
    const now = new Date();
    const end = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const p = new URLSearchParams({
      timeMin: now.toISOString(),
      timeMax: end.toISOString(),
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "10",
    });
    const r = await fetch(`${GC}/calendars/primary/events?${p}`, { headers: h });
    if (!r.ok) return "";
    const j = (await r.json()) as { items?: Array<{ summary?: string; start?: { dateTime?: string; date?: string }; location?: string }> };
    const lines = (j.items ?? []).map((e) => {
      const when = e.start?.dateTime ?? e.start?.date ?? "";
      return `- ${when} — ${e.summary ?? "(untitled)"}${e.location ? ` @ ${e.location}` : ""}`;
    });
    return lines.length ? `## Upcoming Calendar (next 14 days)\n${lines.join("\n")}` : "";
  } catch {
    return "";
  }
}

async function fetchLiveContext(): Promise<string> {
  const lov = process.env.LOVABLE_API_KEY;
  const gm = process.env.GOOGLE_MAIL_API_KEY;
  const gc = process.env.GOOGLE_CALENDAR_API_KEY;
  if (!lov) return "";

  // Parallelize Gmail + Calendar
  const [mail, cal] = await Promise.all([
    gm ? fetchGmail(lov, gm) : Promise.resolve(""),
    gc ? fetchCalendar(lov, gc) : Promise.resolve(""),
  ]);
  const parts = [mail, cal].filter(Boolean);
  if (!parts.length) return "";
  return `\n\n---\nLive user context (read-only, use to ground answers):\n${parts.join("\n\n")}`;
}

export const sendChat = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      throw new Error("LOVABLE_API_KEY is not configured. Enable Lovable AI to use the assistant.");
    }

    const liveContext = data.useContext ? await fetchLiveContext() : "";
    const system = `You are Hardik AI, a friendly, sharp, futuristic AI workspace assistant for students. Be concise, helpful, and proactive. Use markdown formatting when useful.${liveContext}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: system },
          ...data.messages,
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`AI gateway error [${res.status}]: ${body.slice(0, 200)}`);
    }

    const json = await res.json() as { choices: Array<{ message: { content: string } }> };
    return { content: json.choices[0]?.message?.content ?? "", grounded: Boolean(liveContext) };
  });

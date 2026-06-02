import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const GATEWAY = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";
const AI_GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

function headers() {
  const lov = process.env.LOVABLE_API_KEY;
  const gc = process.env.GOOGLE_CALENDAR_API_KEY;
  if (!lov) throw new Error("LOVABLE_API_KEY missing");
  if (!gc) throw new Error("GOOGLE_CALENDAR_API_KEY missing");
  return {
    Authorization: `Bearer ${lov}`,
    "X-Connection-Api-Key": gc,
    "Content-Type": "application/json",
  };
}

export const listEvents = createServerFn({ method: "GET" })
  .inputValidator((d: { days?: number }) => ({ days: Math.min(Math.max(d?.days ?? 7, 1), 60) }))
  .handler(async ({ data }) => {
    try {
      const h = headers();
      const now = new Date();
      const max = new Date(now.getTime() + data.days * 86400_000);
      const params = new URLSearchParams({
        timeMin: now.toISOString(),
        timeMax: max.toISOString(),
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: "30",
      });
      const r = await fetch(`${GATEWAY}/calendars/primary/events?${params}`, { headers: h });
      if (!r.ok) {
        const t = await r.text();
        return { events: [], error: `List failed [${r.status}]: ${t.slice(0, 200)}` };
      }
      const j = (await r.json()) as { items?: any[] };
      const events = (j.items ?? []).map((e: any) => ({
        id: e.id,
        summary: e.summary ?? "(no title)",
        description: e.description ?? "",
        location: e.location ?? "",
        start: e.start?.dateTime ?? e.start?.date ?? "",
        end: e.end?.dateTime ?? e.end?.date ?? "",
        htmlLink: e.htmlLink ?? "",
        allDay: !!e.start?.date,
      }));
      return { events, error: null };
    } catch (e) {
      return { events: [], error: e instanceof Error ? e.message : String(e) };
    }
  });

export const createEventFromText = createServerFn({ method: "POST" })
  .inputValidator(z.object({ text: z.string().min(3).max(2000) }).parse)
  .handler(async ({ data }) => {
    const lov = process.env.LOVABLE_API_KEY;
    if (!lov) return { ok: false, error: "LOVABLE_API_KEY missing" };
    const now = new Date().toISOString();
    const prompt = `Convert this natural-language scheduling request into a JSON Google Calendar event. Current time: ${now} (UTC). Return ONLY raw JSON with keys: summary, description, location, start (ISO 8601 with timezone), end (ISO 8601 with timezone). Default duration 60 min if not specified. Assume UTC if no timezone hinted.\n\nRequest: "${data.text}"`;
    const ar = await fetch(AI_GATEWAY, {
      method: "POST",
      headers: { Authorization: `Bearer ${lov}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!ar.ok) return { ok: false, error: `AI failed [${ar.status}]` };
    const aj = (await ar.json()) as { choices: { message: { content: string } }[] };
    const raw = (aj.choices[0]?.message?.content ?? "").replace(/```json|```/g, "").trim();
    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, error: "AI returned invalid JSON" };
    }
    try {
      const h = headers();
      const body = {
        summary: parsed.summary ?? "Untitled",
        description: parsed.description ?? "",
        location: parsed.location ?? "",
        start: { dateTime: parsed.start },
        end: { dateTime: parsed.end },
      };
      const r = await fetch(`${GATEWAY}/calendars/primary/events`, {
        method: "POST",
        headers: h,
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const t = await r.text();
        return { ok: false, error: `Create failed [${r.status}]: ${t.slice(0, 200)}` };
      }
      const j = await r.json();
      return { ok: true, event: { id: j.id, summary: j.summary, htmlLink: j.htmlLink }, error: null };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  });

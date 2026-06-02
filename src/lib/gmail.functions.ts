import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const GATEWAY = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const AI_GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

function headers() {
  const lov = process.env.LOVABLE_API_KEY;
  const gm = process.env.GOOGLE_MAIL_API_KEY;
  if (!lov) throw new Error("LOVABLE_API_KEY missing");
  if (!gm) throw new Error("GOOGLE_MAIL_API_KEY missing");
  return {
    Authorization: `Bearer ${lov}`,
    "X-Connection-Api-Key": gm,
    "Content-Type": "application/json",
  };
}

type GmailMsg = {
  id: string;
  threadId: string;
  snippet: string;
  labelIds?: string[];
  payload?: { headers?: { name: string; value: string }[] };
};

function header(m: GmailMsg, name: string) {
  return m.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

export const listInbox = createServerFn({ method: "GET" })
  .inputValidator((d: { q?: string; max?: number }) => ({ q: d?.q ?? "", max: Math.min(d?.max ?? 50, 200) }))
  .handler(async ({ data }) => {
    try {
      const h = headers();
      const params = new URLSearchParams({ maxResults: String(data.max), labelIds: "INBOX" });
      if (data.q) params.set("q", data.q);
      const listRes = await fetch(`${GATEWAY}/users/me/messages?${params}`, { headers: h });
      if (!listRes.ok) return { messages: [], error: `List failed [${listRes.status}]` };
      const list = (await listRes.json()) as { messages?: { id: string }[] };
      const ids = (list.messages ?? []).map((m) => m.id);
      const msgs = await Promise.all(
        ids.map(async (id) => {
          const r = await fetch(
            `${GATEWAY}/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
            { headers: h },
          );
          if (!r.ok) return null;
          const m = (await r.json()) as GmailMsg;
          return {
            id: m.id,
            threadId: m.threadId,
            snippet: m.snippet,
            from: header(m, "From"),
            subject: header(m, "Subject"),
            date: header(m, "Date"),
            unread: m.labelIds?.includes("UNREAD") ?? false,
          };
        }),
      );
      return { messages: msgs.filter(Boolean), error: null };
    } catch (e) {
      return { messages: [], error: e instanceof Error ? e.message : String(e) };
    }
  });

export const triageInbox = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      messages: z.array(
        z.object({ id: z.string(), from: z.string(), subject: z.string(), snippet: z.string() }),
      ).max(200),
    }).parse,
  )
  .handler(async ({ data }) => {
    const lov = process.env.LOVABLE_API_KEY;
    if (!lov) return { items: [], error: "LOVABLE_API_KEY missing" };

    // Batch in chunks of 20 to keep prompts focused & avoid token blow-ups
    const CHUNK = 20;
    const chunks: typeof data.messages[] = [];
    for (let i = 0; i < data.messages.length; i += CHUNK) {
      chunks.push(data.messages.slice(i, i + CHUNK));
    }

    const all: Array<{ id: string; category: string; priority: number; reply: string }> = [];
    for (const chunk of chunks) {
      const prompt = `You are an inbox triage AI. For each email return JSON array with id, category (Urgent|Action|FYI|Promo|Social), priority (1-5, 5=highest), and reply (one-sentence suggested reply or empty string). Output ONLY raw JSON array.\n\nEmails:\n${JSON.stringify(chunk)}`;
      const r = await fetch(AI_GATEWAY, {
        method: "POST",
        headers: { Authorization: `Bearer ${lov}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-lite",
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!r.ok) continue;
      const j = (await r.json()) as { choices: { message: { content: string } }[] };
      const txt = j.choices[0]?.message?.content ?? "[]";
      try {
        const cleaned = txt.replace(/```json|```/g, "").trim();
        const items = JSON.parse(cleaned);
        if (Array.isArray(items)) all.push(...items);
      } catch {
        // skip bad chunk
      }
    }
    return { items: all, error: all.length === 0 ? "AI triage returned no items" : null };
  });

export const sendEmail = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      to: z.string().email(),
      subject: z.string().min(1).max(500),
      body: z.string().min(1).max(20000),
    }).parse,
  )
  .handler(async ({ data }) => {
    try {
      const h = headers();
      const rfc =
        `To: ${data.to}\r\nSubject: ${data.subject}\r\nContent-Type: text/plain; charset="UTF-8"\r\n\r\n${data.body}`;
      const raw = Buffer.from(rfc).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      const r = await fetch(`${GATEWAY}/users/me/messages/send`, {
        method: "POST",
        headers: h,
        body: JSON.stringify({ raw }),
      });
      if (!r.ok) {
        const t = await r.text();
        return { ok: false, error: `Send failed [${r.status}]: ${t.slice(0, 200)}` };
      }
      return { ok: true, error: null };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  });

export const draftReplies = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      from: z.string().min(1).max(500),
      subject: z.string().max(500),
      snippet: z.string().max(4000),
    }).parse,
  )
  .handler(async ({ data }) => {
    const lov = process.env.LOVABLE_API_KEY;
    if (!lov) return { drafts: [], error: "LOVABLE_API_KEY missing" };
    const prompt = `You are an email assistant. Generate 3 reply drafts to the email below. Return ONLY raw JSON array of 3 objects, each with: tone ("Short" | "Detailed" | "Decline"), body (the reply text, no greeting/sign-off boilerplate beyond a single line each). Match the sender's language.\n\nFROM: ${data.from}\nSUBJECT: ${data.subject}\nBODY: ${data.snippet}`;
    try {
      const r = await fetch(AI_GATEWAY, {
        method: "POST",
        headers: { Authorization: `Bearer ${lov}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!r.ok) return { drafts: [], error: `AI failed [${r.status}]` };
      const j = (await r.json()) as { choices: { message: { content: string } }[] };
      const txt = (j.choices[0]?.message?.content ?? "[]").replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(txt);
      if (!Array.isArray(parsed)) return { drafts: [], error: "Invalid AI response" };
      const drafts = parsed
        .filter((d) => d && typeof d.body === "string")
        .map((d) => ({ tone: String(d.tone ?? "Reply"), body: String(d.body) }));
      return { drafts, error: null };
    } catch (e) {
      return { drafts: [], error: e instanceof Error ? e.message : String(e) };
    }
  });

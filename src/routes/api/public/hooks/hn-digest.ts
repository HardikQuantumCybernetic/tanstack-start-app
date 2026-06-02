import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const TELEGRAM_GATEWAY = "https://connector-gateway.lovable.dev/telegram";
const AI_GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";
const HN_TOP = "https://hacker-news.firebaseio.com/v0/topstories.json";
const HN_ITEM = (id: number) => `https://hacker-news.firebaseio.com/v0/item/${id}.json`;

type HNItem = {
  id: number;
  title?: string;
  url?: string;
  by?: string;
  score?: number;
  descendants?: number;
  text?: string;
};

async function summarize(apiKey: string, item: HNItem): Promise<string> {
  const prompt = `Summarize this Hacker News post in ONE punchy sentence (max 24 words). Title: "${item.title}"${item.url ? ` URL: ${item.url}` : ""}${item.text ? ` Text: ${item.text.slice(0, 800)}` : ""}`;
  try {
    const r = await fetch(AI_GATEWAY, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!r.ok) return "";
    const j = (await r.json()) as { choices: { message: { content: string } }[] };
    return (j.choices[0]?.message?.content ?? "").trim();
  } catch {
    return "";
  }
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function sendTelegram(lovKey: string, tgKey: string, chatId: string, text: string) {
  const r = await fetch(`${TELEGRAM_GATEWAY}/sendMessage`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovKey}`,
      "X-Connection-Api-Key": tgKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });
  if (!r.ok) {
    const body = await r.text();
    throw new Error(`Telegram sendMessage failed [${r.status}]: ${body.slice(0, 300)}`);
  }
}

async function runDigest() {
  const LOVABLE_API_KEY = process.env.LOVABLE_API_KEY;
  const TELEGRAM_API_KEY = process.env.TELEGRAM_API_KEY;
  const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");
  if (!TELEGRAM_API_KEY) throw new Error("TELEGRAM_API_KEY missing");
  if (!TELEGRAM_CHAT_ID) throw new Error("TELEGRAM_CHAT_ID missing");

  const topRes = await fetch(HN_TOP);
  if (!topRes.ok) throw new Error(`HN topstories failed [${topRes.status}]`);
  const ids = ((await topRes.json()) as number[]).slice(0, 20);

  const items = await Promise.all(
    ids.map(async (id) => {
      const r = await fetch(HN_ITEM(id));
      return r.ok ? ((await r.json()) as HNItem) : null;
    }),
  );
  const valid = items.filter((i): i is HNItem => !!i && !!i.title);

  const header = `🔥 <b>Hacker News — Top 20</b>\n<i>${new Date().toUTCString()}</i>\n`;
  await sendTelegram(LOVABLE_API_KEY, TELEGRAM_API_KEY, TELEGRAM_CHAT_ID, header);

  // Send in batches of 5 to stay within Telegram message size limits
  for (let i = 0; i < valid.length; i += 5) {
    const chunk = valid.slice(i, i + 5);
    const summaries = await Promise.all(chunk.map((it) => summarize(LOVABLE_API_KEY, it)));
    const lines = chunk.map((it, idx) => {
      const n = i + idx + 1;
      const url = it.url ?? `https://news.ycombinator.com/item?id=${it.id}`;
      const hn = `https://news.ycombinator.com/item?id=${it.id}`;
      const title = escapeHtml(it.title ?? "(no title)");
      const summary = summaries[idx] ? `\n   ${escapeHtml(summaries[idx])}` : "";
      const meta = `▲ ${it.score ?? 0} · 💬 ${it.descendants ?? 0}`;
      return `<b>${n}.</b> <a href="${url}">${title}</a>${summary}\n   ${meta} · <a href="${hn}">HN</a>`;
    });
    await sendTelegram(LOVABLE_API_KEY, TELEGRAM_API_KEY, TELEGRAM_CHAT_ID, lines.join("\n\n"));
  }

  return valid.length;
}

export const Route = createFileRoute("/api/public/hooks/hn-digest")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const count = await runDigest();
          await supabaseAdmin.from("hn_digest_runs").insert({
            status: "success",
            articles_sent: count,
          });
          return Response.json({ ok: true, count });
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          console.error("[hn-digest] failed:", msg);
          await supabaseAdmin.from("hn_digest_runs").insert({
            status: "error",
            articles_sent: 0,
            error: msg,
          });
          return Response.json({ ok: false, error: msg }, { status: 500 });
        }
      },
      GET: async () => Response.json({ ok: true, info: "POST to trigger HN digest" }),
    },
  },
});

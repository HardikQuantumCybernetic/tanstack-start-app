import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const AI_GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

export const generateSheet = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      topic: z.string().min(3).max(2000),
      title: z.string().max(200).optional(),
    }).parse,
  )
  .handler(async ({ data }) => {
    const lov = process.env.LOVABLE_API_KEY;
    if (!lov) return { ok: false, error: "LOVABLE_API_KEY missing" };
    try {
      const r = await fetch(AI_GATEWAY, {
        method: "POST",
        headers: { Authorization: `Bearer ${lov}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content:
                "You design useful spreadsheets. Respond with ONLY valid JSON, no prose, no markdown fences. Schema: {\"title\":string,\"columns\":[{\"key\":string,\"label\":string,\"type\":\"text\"|\"number\"|\"date\"|\"currency\"|\"percent\"|\"formula\"}],\"rows\":[object],\"notes\":string}. Each row is an object keyed by column.key. Include 8-20 rows. If a column is type 'formula', put a human-readable formula string (e.g. '=B2*C2') in that cell. Add a short 'notes' paragraph explaining how to use the sheet and any formulas.",
            },
            { role: "user", content: `Topic / brief:\n${data.topic}` },
          ],
        }),
      });
      if (!r.ok) return { ok: false, error: `AI failed [${r.status}]: ${(await r.text()).slice(0, 200)}` };
      const j = (await r.json()) as { choices: { message: { content: string } }[] };
      const raw = (j.choices[0]?.message?.content ?? "").trim();
      const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
      let parsed: { title?: string; columns: any[]; rows: any[]; notes?: string };
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        return { ok: false, error: "AI returned invalid JSON" };
      }
      if (!Array.isArray(parsed.columns) || !Array.isArray(parsed.rows)) {
        return { ok: false, error: "AI response missing columns/rows" };
      }
      return {
        ok: true,
        title: (data.title || parsed.title || data.topic).slice(0, 200),
        columns: parsed.columns,
        rows: parsed.rows,
        notes: parsed.notes ?? "",
        error: null,
      };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  });

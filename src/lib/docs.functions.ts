import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const AI_GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

const KIND_PROMPTS: Record<string, string> = {
  report:
    "Write a well-structured professional REPORT in markdown. Include: # Title, ## Executive Summary, ## Background, ## Key Findings (with bullets), ## Analysis, ## Recommendations, ## Conclusion. Be thorough and cite reasoning.",
  notes:
    "Write concise STUDY NOTES in markdown. Use clear headings, bullet points, bold key terms, short definitions, and a final ## Key Takeaways section. Optimize for quick scanning and recall.",
  study:
    "Create a STUDY GUIDE in markdown. Include: # Topic, ## Overview, ## Core Concepts (with definitions), ## Important Formulas/Facts, ## Worked Examples, ## Practice Questions (with answers in <details>), ## Summary Cheatsheet.",
};

export const generateDoc = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      topic: z.string().min(3).max(2000),
      kind: z.enum(["report", "notes", "study"]),
      title: z.string().max(200).optional(),
    }).parse,
  )
  .handler(async ({ data }) => {
    const lov = process.env.LOVABLE_API_KEY;
    if (!lov) return { ok: false, error: "LOVABLE_API_KEY missing" };
    const system = KIND_PROMPTS[data.kind];
    const userMsg = `Topic / Brief:\n${data.topic}\n\n${data.title ? `Suggested title: ${data.title}\n` : ""}Output only markdown content, no preamble.`;
    try {
      const r = await fetch(AI_GATEWAY, {
        method: "POST",
        headers: { Authorization: `Bearer ${lov}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: system },
            { role: "user", content: userMsg },
          ],
        }),
      });
      if (!r.ok) {
        const t = await r.text();
        return { ok: false, error: `AI failed [${r.status}]: ${t.slice(0, 200)}` };
      }
      const j = (await r.json()) as { choices: { message: { content: string } }[] };
      const content = (j.choices[0]?.message?.content ?? "").trim();
      if (!content) return { ok: false, error: "Empty AI response" };
      // Derive title from first H1 if not provided
      let title = data.title?.trim() || "";
      if (!title) {
        const m = content.match(/^#\s+(.+)$/m);
        title = (m?.[1] ?? data.topic).slice(0, 120);
      }
      return { ok: true, content, title, error: null };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  });

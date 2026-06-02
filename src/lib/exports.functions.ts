import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const AI_GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";
const DOCS_GW = "https://connector-gateway.lovable.dev/google_docs/v1";
const SLIDES_GW = "https://connector-gateway.lovable.dev/google_slides/v1";

function headers(connectorKey: string) {
  return {
    Authorization: `Bearer ${process.env.LOVABLE_API_KEY}`,
    "X-Connection-Api-Key": connectorKey,
    "Content-Type": "application/json",
  };
}

async function aiText(system: string, user: string) {
  const r = await fetch(AI_GATEWAY, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.LOVABLE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
    }),
  });
  if (!r.ok) throw new Error(`AI ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = (await r.json()) as { choices: { message: { content: string } }[] };
  return (j.choices[0]?.message?.content ?? "").trim();
}

function stripJsonFence(s: string) {
  return s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

const Input = z.object({
  topic: z.string().min(3).max(300),
  description: z.string().min(3).max(4000),
}).parse;

// ---------------- Google Docs (.docx via Google Docs) ----------------

export const createGoogleDoc = createServerFn({ method: "POST" })
  .inputValidator(Input)
  .handler(async ({ data }) => {
    const key = process.env.GOOGLE_DOCS_API_KEY;
    if (!key) return { ok: false, error: "Google Docs not connected" };
    if (!process.env.LOVABLE_API_KEY) return { ok: false, error: "LOVABLE_API_KEY missing" };

    try {
      const content = await aiText(
        "You are a professional document writer. Produce a clean, well-structured plain-text document. Use UPPERCASE section headings on their own line. Use simple bullet lines starting with '• '. No markdown, no asterisks, no backticks. Around 600-900 words.",
        `Topic: ${data.topic}\n\nBrief / Description:\n${data.description}\n\nWrite the full document.`,
      );

      // 1. Create empty doc
      const createRes = await fetch(`${DOCS_GW}/documents`, {
        method: "POST",
        headers: headers(key),
        body: JSON.stringify({ title: data.topic.slice(0, 120) }),
      });
      if (!createRes.ok) return { ok: false, error: `Create doc failed [${createRes.status}]: ${(await createRes.text()).slice(0, 200)}` };
      const doc = (await createRes.json()) as { documentId: string; title: string };

      // 2. Insert content at index 1 (start of body)
      const body = `${data.topic}\n\n${content}\n`;
      const upd = await fetch(`${DOCS_GW}/documents/${doc.documentId}:batchUpdate`, {
        method: "POST",
        headers: headers(key),
        body: JSON.stringify({
          requests: [
            { insertText: { location: { index: 1 }, text: body } },
            // Style the first line (title)
            {
              updateParagraphStyle: {
                range: { startIndex: 1, endIndex: 1 + data.topic.length },
                paragraphStyle: { namedStyleType: "TITLE" },
                fields: "namedStyleType",
              },
            },
          ],
        }),
      });
      if (!upd.ok) return { ok: false, error: `Insert failed [${upd.status}]: ${(await upd.text()).slice(0, 200)}` };

      return {
        ok: true,
        documentId: doc.documentId,
        title: doc.title,
        url: `https://docs.google.com/document/d/${doc.documentId}/edit`,
        downloadUrl: `https://docs.google.com/document/d/${doc.documentId}/export?format=docx`,
        error: null,
      };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  });

// ---------------- Google Slides (.pptx via Google Slides) ----------------

type SlidePlan = { title: string; bullets: string[] };

export const createGoogleSlides = createServerFn({ method: "POST" })
  .inputValidator(Input)
  .handler(async ({ data }) => {
    const key = process.env.GOOGLE_SLIDES_API_KEY;
    if (!key) return { ok: false, error: "Google Slides not connected" };
    if (!process.env.LOVABLE_API_KEY) return { ok: false, error: "LOVABLE_API_KEY missing" };

    try {
      const raw = await aiText(
        "You design clear presentation decks. Respond with ONLY valid JSON, no prose or fences. Schema: {\"slides\":[{\"title\":string,\"bullets\":string[3..5]}]}. Produce 6-10 slides. First slide is the title slide (short subtitle as the single bullet). Keep titles <80 chars, bullets <120 chars.",
        `Topic: ${data.topic}\n\nDescription:\n${data.description}`,
      );
      let plan: { slides: SlidePlan[] };
      try {
        plan = JSON.parse(stripJsonFence(raw));
      } catch {
        return { ok: false, error: "AI returned invalid JSON for slides" };
      }
      const slides = (plan.slides ?? []).slice(0, 12).filter((s) => s?.title);
      if (slides.length === 0) return { ok: false, error: "No slides generated" };

      // 1. Create presentation
      const createRes = await fetch(`${SLIDES_GW}/presentations`, {
        method: "POST",
        headers: headers(key),
        body: JSON.stringify({ title: data.topic.slice(0, 120) }),
      });
      if (!createRes.ok) return { ok: false, error: `Create deck failed [${createRes.status}]: ${(await createRes.text()).slice(0, 200)}` };
      const pres = (await createRes.json()) as {
        presentationId: string;
        title: string;
        slides: { objectId: string; pageElements?: { objectId: string; shape?: { placeholder?: { type: string } } }[] }[];
      };

      // First slide already exists as a blank/title slide — we'll fill it then add the rest.
      const firstSlideId = pres.slides[0]?.objectId;

      // Build batch requests
      const requests: any[] = [];

      // For first slide, find existing title placeholder if any; otherwise just create a text box.
      const firstTitlePh = pres.slides[0]?.pageElements?.find(
        (el) => el.shape?.placeholder?.type === "CENTERED_TITLE" || el.shape?.placeholder?.type === "TITLE",
      );
      const firstSubPh = pres.slides[0]?.pageElements?.find(
        (el) => el.shape?.placeholder?.type === "SUBTITLE" || el.shape?.placeholder?.type === "BODY",
      );

      const first = slides[0];
      if (firstSlideId && firstTitlePh) {
        requests.push({ insertText: { objectId: firstTitlePh.objectId, text: first.title } });
      }
      if (firstSlideId && firstSubPh && first.bullets?.length) {
        requests.push({ insertText: { objectId: firstSubPh.objectId, text: first.bullets.join(" • ") } });
      }

      // Remaining slides
      slides.slice(1).forEach((s, i) => {
        const slideId = `slide_${i + 2}`;
        const titleId = `title_${i + 2}`;
        const bodyId = `body_${i + 2}`;
        requests.push({
          createSlide: {
            objectId: slideId,
            slideLayoutReference: { predefinedLayout: "TITLE_AND_BODY" },
            placeholderIdMappings: [
              { layoutPlaceholder: { type: "TITLE", index: 0 }, objectId: titleId },
              { layoutPlaceholder: { type: "BODY", index: 0 }, objectId: bodyId },
            ],
          },
        });
        requests.push({ insertText: { objectId: titleId, text: s.title } });
        const bulletText = (s.bullets ?? []).map((b) => b).join("\n");
        if (bulletText) {
          requests.push({ insertText: { objectId: bodyId, text: bulletText } });
          requests.push({
            createParagraphBullets: {
              objectId: bodyId,
              textRange: { type: "ALL" },
              bulletPreset: "BULLET_DISC_CIRCLE_SQUARE",
            },
          });
        }
      });

      if (requests.length > 0) {
        const upd = await fetch(`${SLIDES_GW}/presentations/${pres.presentationId}:batchUpdate`, {
          method: "POST",
          headers: headers(key),
          body: JSON.stringify({ requests }),
        });
        if (!upd.ok) return { ok: false, error: `Build deck failed [${upd.status}]: ${(await upd.text()).slice(0, 300)}` };
      }

      return {
        ok: true,
        presentationId: pres.presentationId,
        title: pres.title,
        slideCount: slides.length,
        url: `https://docs.google.com/presentation/d/${pres.presentationId}/edit`,
        downloadUrl: `https://docs.google.com/presentation/d/${pres.presentationId}/export/pptx`,
        error: null,
      };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  });

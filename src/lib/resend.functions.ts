import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GenSchema = z.object({
  topic: z.string().min(3).max(500),
  tone: z.string().min(2).max(40).default("friendly professional"),
});

const SendSchema = z.object({
  to: z.string().email(),
  from: z.string().min(3).max(200).default("Hardik <onboarding@resend.dev>"),
  subject: z.string().min(1).max(300),
  html: z.string().min(1).max(200000),
});

export const generateEmailTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => GenSchema.parse(d))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY missing");
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "You generate transactional email templates. Return strict JSON: {\"subject\": string, \"html\": string}. The HTML must be a clean, responsive, inline-styled email body (no <html>/<head>, just the body content) using a white background, ample padding, sans-serif fonts, a single primary CTA button when relevant. No markdown, no commentary.",
          },
          {
            role: "user",
            content: `Topic: ${data.topic}\nTone: ${data.tone}`,
          },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) throw new Error(`AI gateway error ${res.status}: ${await res.text()}`);
    const json = await res.json();
    const content = json.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content);
    return { subject: String(parsed.subject ?? ""), html: String(parsed.html ?? "") };
  });

export const sendEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => SendSchema.parse(d))
  .handler(async ({ data }) => {
    const lovableKey = process.env.LOVABLE_API_KEY;
    const resendKey = process.env.RESEND_API_KEY;
    if (!lovableKey) throw new Error("LOVABLE_API_KEY missing");
    if (!resendKey) throw new Error("RESEND_API_KEY missing — connect Resend in Settings");
    const res = await fetch("https://connector-gateway.lovable.dev/resend/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": resendKey,
      },
      body: JSON.stringify({
        from: data.from,
        to: [data.to],
        subject: data.subject,
        html: data.html,
      }),
    });
    if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
    return await res.json();
  });

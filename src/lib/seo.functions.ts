import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const AI = "https://ai.gateway.lovable.dev/v1/chat/completions";

function normalizeUrl(input: string) {
  let u = input.trim();
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  return u;
}

function extract(html: string) {
  const pick = (re: RegExp) => html.match(re)?.[1]?.trim() ?? "";
  const all = (re: RegExp) => Array.from(html.matchAll(re)).map((m) => m[1].trim());
  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const desc = pick(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
  const canonical = pick(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
  const ogTitle = pick(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
  const ogDesc = pick(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
  const ogImage = pick(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
  const viewport = pick(/<meta[^>]+name=["']viewport["'][^>]+content=["']([^"']+)["']/i);
  const h1s = all(/<h1[^>]*>([\s\S]*?)<\/h1>/gi).map((s) => s.replace(/<[^>]+>/g, ""));
  const h2s = all(/<h2[^>]*>([\s\S]*?)<\/h2>/gi).map((s) => s.replace(/<[^>]+>/g, ""));
  const imgs = Array.from(html.matchAll(/<img\b[^>]*>/gi)).map((m) => m[0]);
  const imgsMissingAlt = imgs.filter((t) => !/\balt\s*=/.test(t)).length;
  const wordCount = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().split(" ").length;
  const links = Array.from(html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)).map((m) => m[1]);
  const hasJsonLd = /<script[^>]+type=["']application\/ld\+json["']/i.test(html);
  return {
    title, desc, canonical, ogTitle, ogDesc, ogImage, viewport,
    h1Count: h1s.length, h1Sample: h1s.slice(0, 3),
    h2Count: h2s.length, h2Sample: h2s.slice(0, 5),
    imgCount: imgs.length, imgsMissingAlt,
    wordCount, linkCount: links.length, hasJsonLd,
  };
}

export const auditSite = createServerFn({ method: "POST" })
  .inputValidator(z.object({ url: z.string().min(3).max(2000) }).parse)
  .handler(async ({ data }) => {
    try {
      const url = normalizeUrl(data.url);
      const r = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 HardikAI-SEO-Bot" },
        redirect: "follow",
      });
      if (!r.ok) return { ok: false, error: `Fetch failed [${r.status}]`, audit: null, ai: null };
      const html = (await r.text()).slice(0, 200000);
      const audit = extract(html);

      const lov = process.env.LOVABLE_API_KEY;
      let ai = "";
      if (lov) {
        const prompt = `You are an expert SEO consultant. Analyze this page audit and return a concise actionable report in Markdown with 3 sections: ## Quick Wins (bullet list), ## Issues (bullet list with severity tags [High]/[Med]/[Low]), ## Suggested Meta (improved title + description). Be specific.\n\nURL: ${url}\nAudit:\n${JSON.stringify(audit, null, 2)}`;
        const a = await fetch(AI, {
          method: "POST",
          headers: { Authorization: `Bearer ${lov}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [{ role: "user", content: prompt }],
          }),
        });
        if (a.ok) {
          const j = (await a.json()) as { choices: { message: { content: string } }[] };
          ai = j.choices[0]?.message?.content ?? "";
        }
      }
      return { ok: true, error: null, url, audit, ai };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e), audit: null, ai: null };
    }
  });

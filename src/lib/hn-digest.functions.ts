import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const triggerHnDigest = createServerFn({ method: "POST" }).handler(async () => {
  const url = `${process.env.SUPABASE_URL ? "" : ""}https://project--2b2d4c98-5f6b-465f-843a-db75f1e6e61b-dev.lovable.app/api/public/hooks/hn-digest`;
  const res = await fetch(url, { method: "POST" });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, ...body };
});

export const listHnRuns = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await supabaseAdmin
    .from("hn_digest_runs")
    .select("id, run_at, status, articles_sent, error")
    .order("run_at", { ascending: false })
    .limit(10);
  if (error) return { runs: [], error: error.message };
  return { runs: data ?? [], error: null };
});

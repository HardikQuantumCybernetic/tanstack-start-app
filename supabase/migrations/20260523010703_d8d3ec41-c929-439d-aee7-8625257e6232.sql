CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE TABLE public.hn_digest_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL,
  articles_sent int NOT NULL DEFAULT 0,
  error text
);

ALTER TABLE public.hn_digest_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "deny all" ON public.hn_digest_runs FOR ALL USING (false) WITH CHECK (false);
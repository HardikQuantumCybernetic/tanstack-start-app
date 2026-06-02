CREATE TABLE public.docs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'report',
  topic TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.docs TO authenticated;
GRANT ALL ON public.docs TO service_role;

ALTER TABLE public.docs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own docs" ON public.docs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own docs" ON public.docs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own docs" ON public.docs FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own docs" ON public.docs FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_docs_user_created ON public.docs(user_id, created_at DESC);

CREATE TRIGGER update_docs_updated_at
BEFORE UPDATE ON public.docs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
CREATE TABLE public.ai_search_usage (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period TEXT NOT NULL,
  search_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, period)
);

GRANT SELECT ON public.ai_search_usage TO authenticated;
GRANT ALL ON public.ai_search_usage TO service_role;

ALTER TABLE public.ai_search_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own search usage"
ON public.ai_search_usage FOR SELECT TO authenticated
USING (auth.uid() = user_id);
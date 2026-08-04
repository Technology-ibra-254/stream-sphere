CREATE TABLE public.tv_link_codes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  token_hash text,
  consumed boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 minutes'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX tv_link_codes_code_idx ON public.tv_link_codes (code);

GRANT ALL ON public.tv_link_codes TO service_role;

ALTER TABLE public.tv_link_codes ENABLE ROW LEVEL SECURITY;
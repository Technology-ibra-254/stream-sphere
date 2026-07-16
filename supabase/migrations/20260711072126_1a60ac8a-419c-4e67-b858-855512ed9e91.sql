
ALTER TABLE public.watch_progress ADD COLUMN IF NOT EXISTS plex_detail_path text;

CREATE TABLE IF NOT EXISTS public.user_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  download_id text NOT NULL,
  tmdb_id integer NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('movie','tv')),
  title text NOT NULL,
  poster_url text,
  season integer NOT NULL DEFAULT 0,
  episode integer NOT NULL DEFAULT 0,
  quality integer NOT NULL DEFAULT 0,
  filename text NOT NULL,
  source_url text NOT NULL,
  plex_detail_path text,
  size_mb double precision,
  downloaded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, download_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_downloads TO authenticated;
GRANT ALL ON public.user_downloads TO service_role;

ALTER TABLE public.user_downloads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own downloads"
  ON public.user_downloads
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS user_downloads_user_updated_idx
  ON public.user_downloads(user_id, updated_at DESC);

CREATE TRIGGER update_user_downloads_updated_at
  BEFORE UPDATE ON public.user_downloads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

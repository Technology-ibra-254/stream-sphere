-- Likes on titles (keyed by PlexHD detail path)
CREATE TABLE public.title_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  detail_path text NOT NULL,
  media_type text NOT NULL DEFAULT 'movie',
  title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, detail_path)
);

GRANT SELECT, INSERT, DELETE ON public.title_likes TO authenticated;
GRANT SELECT ON public.title_likes TO anon;
GRANT ALL ON public.title_likes TO service_role;

ALTER TABLE public.title_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read likes" ON public.title_likes FOR SELECT USING (true);
CREATE POLICY "Users insert own likes" ON public.title_likes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own likes" ON public.title_likes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX title_likes_detail_path_idx ON public.title_likes (detail_path);

-- Comments (with threaded replies via parent_id)
CREATE TABLE public.title_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  detail_path text NOT NULL,
  media_type text NOT NULL DEFAULT 'movie',
  parent_id uuid REFERENCES public.title_comments(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.title_comments TO authenticated;
GRANT SELECT ON public.title_comments TO anon;
GRANT ALL ON public.title_comments TO service_role;

ALTER TABLE public.title_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read comments" ON public.title_comments FOR SELECT USING (true);
CREATE POLICY "Users insert own comments" ON public.title_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own comments" ON public.title_comments FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own comments" ON public.title_comments FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins delete any comment" ON public.title_comments FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX title_comments_detail_path_idx ON public.title_comments (detail_path, created_at DESC);

CREATE TRIGGER update_title_comments_updated_at BEFORE UPDATE ON public.title_comments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime for live comment/like updates
ALTER TABLE public.title_comments REPLICA IDENTITY FULL;
ALTER TABLE public.title_likes REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.title_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.title_likes;
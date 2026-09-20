-- iBlix migration kit — step 1 of 2
-- Run this in the new Supabase project's SQL editor BEFORE 001_full_schema.sql.

-- Storage bucket used for user avatars (policies are created in 001_full_schema.sql)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

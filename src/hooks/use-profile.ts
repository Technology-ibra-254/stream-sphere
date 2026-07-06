import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
}

export const useProfile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user) { setProfile(null); return; }
    setLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("id, display_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle();
    setProfile(data as Profile | null);
    setLoading(false);
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const uploadAvatar = useCallback(async (file: File) => {
    if (!user) throw new Error("Sign in required");
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, cacheControl: "3600" });
    if (upErr) throw upErr;
    // Bucket is private — use signed URL that lives 1 year.
    const { data: signed } = await supabase.storage
      .from("avatars")
      .createSignedUrl(path, 60 * 60 * 24 * 365);
    const url = signed?.signedUrl ?? "";
    const { error: updErr } = await supabase
      .from("profiles")
      .upsert({ id: user.id, avatar_url: url });
    if (updErr) throw updErr;
    await load();
    return url;
  }, [user, load]);

  const updateDisplayName = useCallback(async (name: string) => {
    if (!user) return;
    await supabase.from("profiles").upsert({ id: user.id, display_name: name });
    await load();
  }, [user, load]);

  return { profile, loading, uploadAvatar, updateDisplayName, reload: load };
};

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { detectCountry } from "@/lib/pricing";

const KEY = "iblix.country";
const EVENT = "iblix:country-changed";

export const getStoredCountry = (): string => {
  try {
    const v = localStorage.getItem(KEY);
    if (v) return v.toUpperCase();
  } catch { /* ignore */ }
  return detectCountry();
};

/**
 * User's billing country. Auto-detected, persisted locally and (when signed in)
 * saved to the user's profile so pricing shows in their own currency everywhere.
 */
export const useCountry = () => {
  const { user } = useAuth();
  const [country, setCountryState] = useState<string>(getStoredCountry);
  const [loading, setLoading] = useState(true);

  // keep every mounted instance in sync
  useEffect(() => {
    const onChange = (e: Event) => setCountryState((e as CustomEvent<string>).detail);
    window.addEventListener(EVENT, onChange as EventListener);
    return () => window.removeEventListener(EVENT, onChange as EventListener);
  }, []);

  // hydrate from profile
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) { setLoading(false); return; }
      const { data } = await supabase
        .from("profiles")
        .select("country_code")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled) return;
      const stored = data?.country_code?.toUpperCase();
      if (stored) {
        try { localStorage.setItem(KEY, stored); } catch { /* ignore */ }
        setCountryState(stored);
        window.dispatchEvent(new CustomEvent(EVENT, { detail: stored }));
      } else {
        // backfill the profile with the detected country
        await supabase.from("profiles").update({ country_code: getStoredCountry() }).eq("id", user.id);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [user]);

  const setCountry = async (code: string) => {
    const c = code.toUpperCase();
    try { localStorage.setItem(KEY, c); } catch { /* ignore */ }
    setCountryState(c);
    window.dispatchEvent(new CustomEvent(EVENT, { detail: c }));
    if (user) await supabase.from("profiles").update({ country_code: c }).eq("id", user.id);
  };

  return { country, setCountry, loading };
};

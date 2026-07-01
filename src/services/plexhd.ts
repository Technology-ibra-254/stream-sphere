// PlexHD client service. All requests go through the Supabase edge function
// `plexhd-proxy` so PLEXHD_API_KEY and PLEXHD_TOKEN never touch the browser.
import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const FN_URL = `${SUPABASE_URL}/functions/v1/plexhd-proxy`;

export interface PlexHDSearchItem {
  subjectId: string;
  type: number; // 1 movie, 2 series
  title: string;
  imdbRatingValue?: string;
  imageUrl?: string;
  releaseDate?: string;
  genre?: string;
  duration?: number;
  detailPath: string;
  countryName?: string;
}

export interface PlexHDStream {
  id: string;
  quality: number;
  sizeBytes?: number;
  sizeMB?: number;
  sizeGB?: string;
  url: string;           // proxied stream URL (already routed through edge fn)
  downloadUrl: string;   // proxied download URL with filename attachment
}

export interface PlexHDCaption {
  id: string;
  lan: string;
  lanName: string;
  url: string;           // proxied subtitle URL
  size?: string;
  delay?: number;
}

export interface PlexHDVidSource {
  stream: PlexHDStream[];
  caption: PlexHDCaption[];
}

async function callJson<T>(action: string, params: Record<string, string | number>): Promise<T> {
  const q = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params)) q.set(k, String(v));
  const { data: { session } } = await supabase.auth.getSession();
  const headers: HeadersInit = {};
  const anonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;
  if (anonKey) (headers as Record<string, string>)["apikey"] = anonKey;
  const token = session?.access_token || anonKey;
  if (token) (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${FN_URL}?${q.toString()}`, { headers });
  if (!res.ok) throw new Error(`PlexHD ${action} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export const plexhd = {
  search: (keyword: string, page = 1) =>
    callJson<{ items: PlexHDSearchItem[]; pager?: unknown }>("search", { keyword, page }),

  vidSource: (detailPath: string, sea = 0, eps = 0) =>
    callJson<PlexHDVidSource>("vid-source", { detailPath, sea, eps }),

  // Given a TMDB title, find best matching PlexHD detailPath.
  async resolveDetailPath(
    title: string,
    year?: string,
  ): Promise<{ detailPath: string; subjectId: string } | null> {
    try {
      const r = await plexhd.search(title);
      if (!r.items?.length) return null;
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const t = norm(title);
      // Prefer exact title match, optionally year-aware.
      const scored = r.items.map((it) => {
        let score = 0;
        if (norm(it.title) === t) score += 10;
        else if (norm(it.title).startsWith(t)) score += 6;
        else if (norm(it.title).includes(t)) score += 3;
        if (year && it.releaseDate?.startsWith(year)) score += 5;
        return { it, score };
      });
      scored.sort((a, b) => b.score - a.score);
      const best = scored[0];
      if (!best || best.score === 0) return null;
      return { detailPath: best.it.detailPath, subjectId: best.it.subjectId };
    } catch {
      return null;
    }
  },
};

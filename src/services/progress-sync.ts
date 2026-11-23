// Cross-device watch progress sync via Supabase.
// - Local writes remain the source of truth for guests.
// - Signed-in users get their progress mirrored to `public.watch_progress`
//   (debounced) and merged back on login / player load.
import { supabase } from "@/integrations/supabase/client";
import type { WatchProgress } from "@/hooks/use-watchlist";
import {
  progressKey,
  saveProgressLocal,
  readProgressMap,
  writeProgressMap,
} from "@/hooks/use-watchlist";

const PENDING: Map<string, ReturnType<typeof setTimeout>> = new Map();
const CONTINUE_KEY = "iblix_continue";

interface RemoteRow {
  media_type: "movie" | "tv";
  tmdb_id: number;
  season: number;
  episode: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  episode_name: string | null;
  position_seconds: number;
  duration_seconds: number;
  updated_at: string;
  plex_detail_path: string | null;
}

async function getUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

/** Debounced upsert (2s) — reduces write volume during timeupdate. */
export function queueRemoteProgress(
  tmdbId: number,
  type: "movie" | "tv",
  season: number,
  episode: number,
  time: number,
  duration: number,
) {
  const k = progressKey(tmdbId, type, season, episode);
  const existing = PENDING.get(k);
  if (existing) clearTimeout(existing);
  const t = setTimeout(() => {
    PENDING.delete(k);
    void flushOne(tmdbId, type, season, episode, time, duration);
  }, 2000);
  PENDING.set(k, t);
}

async function flushOne(
  tmdbId: number,
  type: "movie" | "tv",
  season: number,
  episode: number,
  time: number,
  duration: number,
) {
  const userId = await getUserId();
  if (!userId) return;
  // Enrich with title/poster from local continue list if present.
  let title = "";
  let poster_path: string | null = null;
  let backdrop_path: string | null = null;
  let episode_name: string | null = null;
  let plex_detail_path: string | null = null;
  try {
    const list: WatchProgress[] = JSON.parse(localStorage.getItem(CONTINUE_KEY) || "[]");
    const hit = list.find(
      (i) =>
        i.id === tmdbId &&
        i.type === type &&
        (i.season || 0) === (season || 0) &&
        (i.episode || 0) === (episode || 0),
    );
    if (hit) {
      title = hit.title;
      poster_path = hit.poster_path;
      backdrop_path = hit.backdrop_path;
      episode_name = hit.episodeName ?? null;
      plex_detail_path = hit.plexDetailPath ?? null;
    }
  } catch { /* ignore */ }

  await supabase.from("watch_progress").upsert(
    {
      user_id: userId,
      media_type: type,
      tmdb_id: tmdbId,
      season,
      episode,
      title: title || `${type}:${tmdbId}`,
      poster_path,
      backdrop_path,
      episode_name,
      plex_detail_path,
      position_seconds: time,
      duration_seconds: duration,
    },
    { onConflict: "user_id,media_type,tmdb_id,season,episode" },
  );
}

/** Fetch a single row from the server (used by the player on load). */
export async function fetchRemoteProgress(
  tmdbId: number,
  type: "movie" | "tv",
  season = 0,
  episode = 0,
): Promise<{ time: number; duration: number; updated: number } | null> {
  const userId = await getUserId();
  if (!userId) return null;
  const { data } = await supabase
    .from("watch_progress")
    .select("position_seconds,duration_seconds,updated_at")
    .eq("user_id", userId)
    .eq("media_type", type)
    .eq("tmdb_id", tmdbId)
    .eq("season", season)
    .eq("episode", episode)
    .maybeSingle();
  if (!data) return null;
  return {
    time: Number(data.position_seconds) || 0,
    duration: Number(data.duration_seconds) || 0,
    updated: new Date(data.updated_at).getTime(),
  };
}

/** Full pull on login — merge remote rows into local storage (remote wins if newer). */
export async function pullAllRemoteProgress() {
  const userId = await getUserId();
  if (!userId) return;
  const { data, error } = await supabase
    .from("watch_progress")
    .select("tmdb_id, media_type, season, episode, position_seconds, duration_seconds, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error || !data) return;
  const rows = data as RemoteRow[];

  // Merge into progress map.
  const map = readProgressMap();
  for (const r of rows) {
    const k = progressKey(r.tmdb_id, r.media_type, r.season, r.episode);
    const localUpdated = map[k]?.updated ?? 0;
    const remoteUpdated = new Date(r.updated_at).getTime();
    if (remoteUpdated > localUpdated) {
      map[k] = {
        time: Number(r.position_seconds) || 0,
        duration: Number(r.duration_seconds) || 0,
        updated: remoteUpdated,
      };
    }
  }
  writeProgressMap(map);

  // Merge into continue-watching list.
  try {
    const existing: WatchProgress[] = JSON.parse(localStorage.getItem(CONTINUE_KEY) || "[]");
    const byKey = new Map<string, WatchProgress>();
    for (const i of existing) {
      byKey.set(progressKey(i.id, i.type, i.season || 0, i.episode || 0), i);
    }
    for (const r of rows) {
      const k = progressKey(r.tmdb_id, r.media_type, r.season, r.episode);
      const local = byKey.get(k);
      const remoteTs = new Date(r.updated_at).getTime();
      if (!local || (local.timestamp || 0) < remoteTs) {
        byKey.set(k, {
          id: r.tmdb_id,
          type: r.media_type,
          title: r.title,
          poster_path: r.poster_path,
          backdrop_path: r.backdrop_path,
          season: r.season || undefined,
          episode: r.episode || undefined,
          episodeName: r.episode_name || undefined,
          plexDetailPath: r.plex_detail_path || undefined,
          progress: Number(r.position_seconds) || 0,
          duration: Number(r.duration_seconds) || 0,
          timestamp: remoteTs,
        });
      }
    }
    const merged = Array.from(byKey.values())
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
      .slice(0, 40);
    localStorage.setItem(CONTINUE_KEY, JSON.stringify(merged));
    // Nudge listeners.
    window.dispatchEvent(new StorageEvent("storage", { key: CONTINUE_KEY }));
  } catch { /* ignore */ }

  // Re-mirror local progress values through helper to keep continue list in sync.
  for (const r of rows) {
    saveProgressLocal(
      r.tmdb_id,
      r.media_type,
      r.season,
      r.episode,
      Number(r.position_seconds) || 0,
      Number(r.duration_seconds) || 0,
    );
  }
}

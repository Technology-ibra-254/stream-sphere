import { useState, useEffect, useCallback } from "react";

export interface WatchProgress {
  id: number;
  type: "movie" | "tv";
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  timestamp: number;
  season?: number;
  episode?: number;
  episodeName?: string;
  progress?: number; // seconds
  duration?: number; // seconds
  /** PlexHD detail path — presence marks the entry as coming from the PlexHD catalog. */
  plexDetailPath?: string;
}

const WATCHLIST_KEY = "iblix_watchlist";
const CONTINUE_KEY = "iblix_continue";
const PROGRESS_KEY = "iblix_progress";

function getStorage<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function setStorage<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

export function progressKey(id: number, type: "movie" | "tv", season = 0, episode = 0) {
  return `${type}:${id}:${season}:${episode}`;
}

export type ProgressMap = Record<string, { time: number; duration: number; updated: number }>;

export function readProgressMap(): ProgressMap {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
  } catch {
    return {};
  }
}

export function writeProgressMap(map: ProgressMap) {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
}

export function getSavedProgress(id: number, type: "movie" | "tv", season = 0, episode = 0) {
  const map = readProgressMap();
  return map[progressKey(id, type, season, episode)];
}

/** Local-only write (no remote sync). Safe to call from server-sync merges. */
export function saveProgressLocal(
  id: number,
  type: "movie" | "tv",
  season: number,
  episode: number,
  time: number,
  duration: number,
) {
  const map = readProgressMap();
  map[progressKey(id, type, season, episode)] = { time, duration, updated: Date.now() };
  writeProgressMap(map);

  // Mirror into continue-watching entry so UI reflects the resume point.
  try {
    const list: WatchProgress[] = JSON.parse(localStorage.getItem(CONTINUE_KEY) || "[]");
    const idx = list.findIndex(
      (i) =>
        i.id === id &&
        i.type === type &&
        (i.season || 0) === (season || 0) &&
        (i.episode || 0) === (episode || 0),
    );
    if (idx >= 0) {
      list[idx] = { ...list[idx], progress: time, duration, timestamp: Date.now() };
      localStorage.setItem(CONTINUE_KEY, JSON.stringify(list));
    }
  } catch {
    /* ignore */
  }
}

export function saveProgressToStore(
  id: number,
  type: "movie" | "tv",
  season: number,
  episode: number,
  time: number,
  duration: number,
) {
  saveProgressLocal(id, type, season, episode, time, duration);
  // Fire-and-forget remote sync for signed-in users (debounced inside).
  void import("@/services/progress-sync").then((m) =>
    m.queueRemoteProgress(id, type, season, episode, time, duration),
  );
}


export function useWatchlist() {
  const [items, setItems] = useState<WatchProgress[]>(() => getStorage(WATCHLIST_KEY));

  const toggle = useCallback((item: Omit<WatchProgress, "timestamp">) => {
    setItems((prev) => {
      const exists = prev.some((i) => i.id === item.id && i.type === item.type);
      const next = exists
        ? prev.filter((i) => !(i.id === item.id && i.type === item.type))
        : [{ ...item, timestamp: Date.now() }, ...prev];
      setStorage(WATCHLIST_KEY, next);
      return next;
    });
  }, []);

  const isInWatchlist = useCallback(
    (id: number, type: "movie" | "tv") => items.some((i) => i.id === id && i.type === type),
    [items]
  );

  return { items, toggle, isInWatchlist };
}

export function useContinueWatching() {
  const [items, setItems] = useState<WatchProgress[]>(() => getStorage(CONTINUE_KEY));

  // Keep in sync with progress writes from the player (other components/tabs).
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CONTINUE_KEY || e.key === PROGRESS_KEY) {
        setItems(getStorage(CONTINUE_KEY));
      }
    };
    const onFocus = () => setItems(getStorage(CONTINUE_KEY));
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const upsert = useCallback((item: Omit<WatchProgress, "timestamp">) => {
    setItems((prev) => {
      const filtered = prev.filter(
        (i) =>
          !(
            i.id === item.id &&
            i.type === item.type &&
            (i.season || 0) === (item.season || 0) &&
            (i.episode || 0) === (item.episode || 0)
          ),
      );
      // Preserve stored progress if we have any.
      const saved = getSavedProgress(item.id, item.type, item.season || 0, item.episode || 0);
      const merged: WatchProgress = {
        ...item,
        timestamp: Date.now(),
        progress: saved?.time,
        duration: saved?.duration,
      };
      const next = [merged, ...filtered].slice(0, 20);
      setStorage(CONTINUE_KEY, next);
      return next;
    });
  }, []);

  return { items, upsert };
}

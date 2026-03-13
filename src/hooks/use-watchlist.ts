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
}

const WATCHLIST_KEY = "iblix_watchlist";
const CONTINUE_KEY = "iblix_continue";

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

  const upsert = useCallback((item: Omit<WatchProgress, "timestamp">) => {
    setItems((prev) => {
      const filtered = prev.filter((i) => !(i.id === item.id && i.type === item.type));
      const next = [{ ...item, timestamp: Date.now() }, ...filtered].slice(0, 20);
      setStorage(CONTINUE_KEY, next);
      return next;
    });
  }, []);

  return { items, upsert };
}

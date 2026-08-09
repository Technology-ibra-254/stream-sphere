import { useEffect, useState } from "react";
import { getNetworkBadge } from "@/lib/network-badge";

const API_KEY = "2dca580c2a14b55200e784d157207b4d";
const IMG = "https://image.tmdb.org/t/p/w92";
const LS_KEY = "iblix_network_logos_v1";

type Cache = Record<string, string>; // title key -> logo path or "" (none)

let mem: Cache | null = null;
const inflight = new Map<string, Promise<string>>();

const load = (): Cache => {
  if (mem) return mem;
  try {
    mem = JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch {
    mem = {};
  }
  return mem!;
};

const save = () => {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(mem || {}));
  } catch {
    /* ignore */
  }
};

const keyOf = (title: string, isTV: boolean) =>
  `${isTV ? "tv" : "mv"}:${title.toLowerCase().trim()}`;

async function fetchLogo(title: string, isTV: boolean): Promise<string> {
  const type = isTV ? "tv" : "movie";
  const search = await fetch(
    `https://api.themoviedb.org/3/search/${type}?api_key=${API_KEY}&language=en-US&query=${encodeURIComponent(title)}`
  ).then((r) => (r.ok ? r.json() : null));
  const id = search?.results?.[0]?.id;
  if (!id) return "";
  const details = await fetch(
    `https://api.themoviedb.org/3/${type}/${id}?api_key=${API_KEY}&language=en-US`
  ).then((r) => (r.ok ? r.json() : null));
  const logo =
    details?.networks?.find((n: { logo_path?: string }) => n.logo_path)?.logo_path ||
    details?.production_companies?.find((c: { logo_path?: string }) => c.logo_path)?.logo_path ||
    "";
  return logo || "";
}

/**
 * Resolves the original network / studio logo for a title (TMDB), cached locally.
 * Falls back to the local wordmark badge when no logo is available.
 */
export function useNetworkLogo(title?: string | null, isTV = false) {
  const [logo, setLogo] = useState<string>(() => {
    if (!title) return "";
    return load()[keyOf(title, isTV)] ?? "";
  });

  useEffect(() => {
    if (!title) return;
    const k = keyOf(title, isTV);
    const cache = load();
    if (k in cache) {
      setLogo(cache[k]);
      return;
    }
    let alive = true;
    let p = inflight.get(k);
    if (!p) {
      p = fetchLogo(title, isTV)
        .catch(() => "")
        .then((res) => {
          const c = load();
          c[k] = res;
          save();
          inflight.delete(k);
          return res;
        });
      inflight.set(k, p);
    }
    p.then((res) => {
      if (alive) setLogo(res);
    });
    return () => {
      alive = false;
    };
  }, [title, isTV]);

  return {
    logoUrl: logo ? `${IMG}${logo}` : null,
    fallback: getNetworkBadge(title),
  };
}

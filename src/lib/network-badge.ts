import { PROVIDERS } from "@/lib/providers";

export interface NetworkBadge {
  id: string;
  name: string;
  /** Short mark rendered in the corner badge. */
  mark: string;
  color: string;
  bg: string;
  font: string;
}

const MARKS: Record<string, string> = {
  netflix: "N",
  disney: "D+",
  prime: "prime",
  hbo: "MAX",
  apple: "tv+",
  hulu: "hulu",
  paramount: "P+",
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const INDEX: Record<string, NetworkBadge> = (() => {
  const map: Record<string, NetworkBadge> = {};
  for (const p of PROVIDERS) {
    const badge: NetworkBadge = {
      id: p.id,
      name: p.name,
      mark: MARKS[p.id] || p.wordmark,
      color: p.color,
      bg: p.bg,
      font: p.font,
    };
    for (const t of p.titles) map[norm(t)] = badge;
  }
  return map;
})();

/** Best-effort lookup of the original network for a title. */
export const getNetworkBadge = (title?: string | null): NetworkBadge | null => {
  if (!title) return null;
  const key = norm(title);
  if (INDEX[key]) return INDEX[key];
  // loose match: title starts with a known catalogue entry (e.g. subtitles)
  for (const k of Object.keys(INDEX)) {
    if (k.length > 6 && (key.startsWith(k) || k.startsWith(key))) return INDEX[k];
  }
  return null;
};

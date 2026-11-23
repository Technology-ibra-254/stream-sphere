import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import type { WatchProgress } from "@/hooks/use-watchlist";

export interface GalleryEntry {
  key: string;
  title: string;
  poster: string | null;
  backdrop?: string | null;
  meta: string[];
  description?: string;
  progressPct?: number;
  onPlay: () => void;
}

export function entryFromItem(
  h: WatchProgress,
  onPlay: () => void,
  opts: { showProgress?: boolean } = {},
): GalleryEntry {
  const pct =
    h.progress && h.duration ? Math.min(100, Math.max(2, (h.progress / h.duration) * 100)) : 0;
  const meta = [
    h.type === "tv" ? "Series" : "Film",
    h.type === "tv" && h.season ? `S${h.season}:E${h.episode || 1}` : null,
    opts.showProgress && pct > 0 ? `${Math.round(pct)}% watched` : null,
  ].filter(Boolean) as string[];
  return {
    key: `${h.type}-${h.plexDetailPath || h.id}-${h.season || 0}-${h.episode || 0}`,
    title: h.title,
    poster: h.poster_path,
    backdrop: h.backdrop_path,
    meta,
    description: h.episodeName || undefined,
    progressPct: opts.showProgress ? pct : 0,
    onPlay,
  };
}

/** Netflix "My Netflix" style gallery: selected title shown as a large card on
 *  the left, the rest of the collection scrolls beside it, with metadata and a
 *  description underneath the strip. */
export default function NetflixGallery({
  title,
  entries,
}: {
  title: string;
  entries: GalleryEntry[];
}) {
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    if (selected >= entries.length) setSelected(0);
  }, [entries.length, selected]);

  if (entries.length === 0) return null;
  const active = entries[selected] ?? entries[0];

  return (
    <section className="section-reveal-enter mt-8">
      <h2 className="text-reveal-wipe px-5 mb-2.5 text-[17px] font-bold text-foreground">{title}</h2>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide px-5 pb-1">
        {entries.map((e, i) => {
          const isActive = i === selected;
          return (
            <button
              key={e.key}
              onClick={() => (isActive ? e.onPlay() : setSelected(i))}
              className={`card-cinematic-lift relative flex-shrink-0 overflow-hidden rounded-[6px] bg-secondary ${
                isActive ? "w-[240px] ring-2 ring-foreground" : "w-[104px]"
              }`}
              style={{ aspectRatio: isActive ? "16 / 10" : "2 / 3" }}
              aria-label={e.title}
              aria-current={isActive}
            >
              {(isActive ? e.backdrop || e.poster : e.poster) && (
                <img
                  src={(isActive ? e.backdrop || e.poster : e.poster) as string}
                  alt={e.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              )}
              {isActive && (
                <>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  <span className="absolute left-2.5 bottom-2.5 flex items-center gap-1.5 rounded-[3px] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-black">
                    <Play className="h-3 w-3 fill-black" /> Play
                  </span>
                </>
              )}
              {!!e.progressPct && (
                <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/25">
                  <div className="h-full bg-primary" style={{ width: `${e.progressPct}%` }} />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="px-5 mt-3">
        <p className="text-[13px] font-medium text-foreground">
          {[active.title, ...active.meta].map((m, i) => (
            <span key={i}>
              {i > 0 && <span className="mx-1.5 text-primary">•</span>}
              {m}
            </span>
          ))}
        </p>
        {active.description && (
          <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground line-clamp-3">
            {active.description}
          </p>
        )}
      </div>
    </section>
  );
}

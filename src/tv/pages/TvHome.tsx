import { useEffect, useState } from "react";
import { usePlexHome, usePlexTrending } from "@/hooks/use-plexhd";
import { PlexHDSearchItem } from "@/services/plexhd";
import { useContinueWatching } from "@/hooks/use-watchlist";
import { TvFocusable, TvRow } from "../components/Focusable";
import { TvPoster } from "../components/TvPoster";
import { Play, Plus, TrendingUp, Star } from "lucide-react";

/** Map a stored continue-watching entry back to a Plex item the TV shell can open. */
const toPlexItem = (i: {
  id: number;
  type: "movie" | "tv";
  title: string;
  poster_path?: string;
  plexDetailPath?: string;
}): PlexHDSearchItem => ({
  subjectId: String(i.id),
  type: i.type === "tv" ? 2 : 1,
  title: i.title,
  imageUrl: i.poster_path,
  detailPath: i.plexDetailPath || "",
});

export default function TvHome({
  onOpen,
  onPlay,
}: {
  onOpen: (item: PlexHDSearchItem) => void;
  onPlay: (item: PlexHDSearchItem, season?: number, episode?: number) => void;
}) {
  const home = usePlexHome();
  const trending = usePlexTrending();
  const { items: continueItems } = useContinueWatching();
  const rows = (home.data as { title?: string; items?: PlexHDSearchItem[] }[]) || [];
  const [heroIdx, setHeroIdx] = useState(0);

  const heroList = ((trending.data as PlexHDSearchItem[]) || []).slice(0, 9);
  const hero = heroList[heroIdx];
  const resumable = continueItems.filter((i) => !!i.plexDetailPath);

  useEffect(() => {
    if (heroList.length < 2) return;
    const id = window.setInterval(
      () => setHeroIdx((i) => (i + 1) % heroList.length),
      8000,
    );
    return () => window.clearInterval(id);
  }, [heroList.length]);

  return (
    <div>
      {hero && (
        <div className="tv-hero">
          {hero.imageUrl && <img className="tv-hero-img" src={hero.imageUrl} alt="" />}
          <div className="tv-hero-overlay" />
          <div className="tv-hero-content">
            <div className="tv-hero-badge">
              <TrendingUp size={18} /> Trending Now
            </div>
            <div className="tv-hero-title">{hero.title}</div>
            <div className="tv-hero-meta">
              {[
                hero.releaseDate?.slice(0, 4),
                hero.type === 2 ? "Series" : "Movie",
                ...(hero.genre ? hero.genre.split(/[,·]/).slice(0, 2).map((g) => g.trim()) : []),
              ]
                .filter(Boolean)
                .map((chunk, i, arr) => (
                  <span key={`${chunk}-${i}`} style={{ display: "inline-flex", gap: 14 }}>
                    {chunk}
                    {i < arr.length - 1 && <span className="tv-hero-dot">•</span>}
                  </span>
                ))}
            </div>
            {hero.description && (
              <div className="tv-hero-desc">
                {hero.description.slice(0, 200)}
                {hero.description.length > 200 ? "…" : ""}
              </div>
            )}
            <div className="tv-hero-actions">
              <TvFocusable autoFocus onClick={() => onPlay(hero)} className="tv-btn tv-btn-primary">
                <Play size={24} fill="currentColor" /> Play Now
              </TvFocusable>
              <TvFocusable onClick={() => onOpen(hero)} className="tv-btn tv-btn-secondary">
                <Plus size={24} /> My List
              </TvFocusable>
            </div>
          </div>

          <div className="tv-hero-dots">
            {heroList.map((_, i) => (
              <span key={i} className={i === heroIdx ? "on" : ""} />
            ))}
          </div>

          {hero.imdbRatingValue && (
            <div className="tv-imdb-badge">
              <Star size={26} fill="#f5c518" color="#f5c518" />
              <div>
                <div className="tv-imdb-score">{hero.imdbRatingValue}</div>
                <div className="tv-imdb-label">IMDb</div>
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{ padding: "0 0 96px" }}>
        {resumable.length > 0 && (
          <TvRow title="Continue Watching">
            {resumable.map((i) => {
              const pct =
                i.progress && i.duration
                  ? Math.min(100, Math.max(3, (i.progress / i.duration) * 100))
                  : 0;
              return (
                <TvFocusable
                  key={`${i.type}-${i.id}-${i.season || 0}-${i.episode || 0}`}
                  className="tv-card tv-cw-card"
                  onClick={() => onPlay(toPlexItem(i), i.season, i.episode)}
                >
                  <div
                    className="tv-cw-thumb"
                    style={{
                      backgroundImage: i.poster_path
                        ? `url(${i.poster_path})`
                        : "linear-gradient(135deg,#222,#111)",
                    }}
                  >
                    <span className="tv-cw-play">
                      <Play size={30} fill="#fff" color="#fff" />
                    </span>
                  </div>
                  <div className="tv-cw-info">
                    <div className="tv-cw-title">{i.title}</div>
                    <div className="tv-cw-sub">
                      {i.type === "tv" ? `S${i.season || 1} E${i.episode || 1}` : "Movie"}
                    </div>
                    <div className="tv-cw-bar">
                      <div style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </TvFocusable>
              );
            })}
          </TvRow>
        )}

        {rows.map((row, ri) => (
          <TvRow key={ri} title={row.title || `Row ${ri + 1}`}>
            {(row.items || []).slice(0, 20).map((it, i) => (
              <TvPoster
                key={it.subjectId + i}
                item={it}
                onSelect={onOpen}
                showDownload
                onDownload={onOpen}
              />
            ))}
          </TvRow>
        ))}
      </div>
    </div>
  );
}

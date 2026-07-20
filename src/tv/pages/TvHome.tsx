import { useState, useEffect } from "react";
import { usePlexHome, usePlexTrending } from "@/hooks/use-plexhd";
import { PlexHDSearchItem } from "@/services/plexhd";
import { TvFocusable } from "../components/Focusable";
import { TvRow } from "../components/Focusable";
import { TvPoster } from "../components/TvPoster";
import { Play, Info } from "lucide-react";

export default function TvHome({
  onOpen,
}: {
  onOpen: (item: PlexHDSearchItem) => void;
}) {
  const home = usePlexHome();
  const trending = usePlexTrending();
  const rows = (home.data as { title?: string; items?: PlexHDSearchItem[] }[]) || [];
  const [heroIdx, setHeroIdx] = useState(0);

  const heroList = (trending.data as PlexHDSearchItem[] || []).slice(0, 6);
  const hero = heroList[heroIdx];

  // Rotate hero every 8s
  useEffect(() => {
    if (heroList.length < 2) return;
    const id = window.setInterval(
      () => setHeroIdx((i) => (i + 1) % heroList.length),
      8000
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
            <div className="tv-hero-title">{hero.title}</div>
            {hero.description && (
              <div className="tv-hero-desc">
                {hero.description.slice(0, 260)}
                {hero.description.length > 260 ? "…" : ""}
              </div>
            )}
            <div className="tv-hero-actions">
              <TvFocusable
                autoFocus
                onClick={() => onOpen(hero)}
                className="tv-btn tv-btn-primary"
              >
                <Play size={24} fill="currentColor" /> Play
              </TvFocusable>
              <TvFocusable
                onClick={() => onOpen(hero)}
                className="tv-btn tv-btn-secondary"
              >
                <Info size={22} /> More Info
              </TvFocusable>
            </div>
          </div>
        </div>
      )}

      <div style={{ padding: "0 32px 96px" }}>
        {rows.map((row, ri) => (
          <TvRow key={ri} title={row.title || `Row ${ri + 1}`}>
            {(row.items || []).slice(0, 20).map((it, i) => (
              <TvPoster
                key={it.subjectId + i}
                item={it}
                onSelect={onOpen}
              />
            ))}
          </TvRow>
        ))}
      </div>
    </div>
  );
}

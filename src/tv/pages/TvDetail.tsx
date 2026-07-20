import { useEffect, useMemo, useState } from "react";
import { PlexHDSearchItem } from "@/services/plexhd";
import { plexhd } from "@/services/plexhd";
import { TvFocusable, TvRow } from "../components/Focusable";
import { TvPoster } from "../components/TvPoster";
import { Play, ArrowLeft, Download } from "lucide-react";

export default function TvDetail({
  item,
  onBack,
  onPlay,
}: {
  item: PlexHDSearchItem;
  onBack: () => void;
  onPlay: (item: PlexHDSearchItem) => void;
}) {
  const [similar, setSimilar] = useState<PlexHDSearchItem[]>([]);

  useEffect(() => {
    const guess = item.title;
    plexhd
      .search(guess)
      .then((r) =>
        setSimilar((r.items || []).filter((i) => i.subjectId !== item.subjectId).slice(0, 20))
      )
      .catch(() => setSimilar([]));
  }, [item.subjectId, item.title]);

  const isTv = item.type === 2;

  return (
    <div>
      <div className="tv-detail-hero">
        {item.imageUrl && <img className="tv-hero-img" src={item.imageUrl} alt="" />}
        <div className="tv-hero-overlay" />
        <div style={{ position: "absolute", top: 24, right: 32 }}>
          <TvFocusable
            onClick={onBack}
            className="tv-btn tv-btn-secondary"
            style={{ padding: "12px 20px", fontSize: 16 }}
          >
            <ArrowLeft size={20} /> Back
          </TvFocusable>
        </div>
        <div className="tv-hero-content" style={{ bottom: 32 }}>
          <div className="tv-hero-title" style={{ fontSize: 56 }}>
            {item.title}
          </div>
          <div className="tv-hero-desc" style={{ fontSize: 18 }}>
            {[item.releaseDate, item.genre, item.countryName].filter(Boolean).join(" · ")}
            {item.imdbRatingValue ? ` · ★ ${item.imdbRatingValue}` : ""}
          </div>
          {item.description && (
            <div className="tv-hero-desc">
              {item.description.slice(0, 320)}
              {item.description.length > 320 ? "…" : ""}
            </div>
          )}
          <div className="tv-hero-actions">
            <TvFocusable
              autoFocus
              onClick={() => onPlay(item)}
              className="tv-btn tv-btn-primary"
            >
              <Play size={24} fill="currentColor" /> {isTv ? "Play S1 · E1" : "Play"}
            </TvFocusable>
            <TvFocusable className="tv-btn tv-btn-secondary" onClick={() => onPlay(item)}>
              <Download size={22} /> Download
            </TvFocusable>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <div style={{ padding: "0 32px 96px" }}>
          <TvRow title="More Like This">
            {similar.map((it, i) => (
              <TvPoster key={it.subjectId + i} item={it} onSelect={onPlay} />
            ))}
          </TvRow>
        </div>
      )}
    </div>
  );
}

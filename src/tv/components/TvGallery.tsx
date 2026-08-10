import { useState } from "react";
import { Play } from "lucide-react";
import { TvFocusable, TvRow } from "./Focusable";

export interface TvGalleryEntry {
  key: string;
  title: string;
  poster?: string | null;
  backdrop?: string | null;
  meta: string[];
  description?: string;
  progressPct?: number;
  onPlay: () => void;
}

/** Netflix "My Netflix" style gallery for the TV shell: the focused title
 *  becomes a large landscape card, the rest of the row stays as posters, and
 *  metadata + description sit beneath the strip. */
export default function TvGallery({
  title,
  entries,
  emptyText,
  autoFocusFirst,
}: {
  title: string;
  entries: TvGalleryEntry[];
  emptyText: string;
  autoFocusFirst?: boolean;
}) {
  const [selected, setSelected] = useState(0);
  const active = entries[selected] ?? entries[0];

  return (
    <div style={{ marginTop: 40 }}>
      <div className="tv-row-title" style={{ padding: 0, marginBottom: 14 }}>{title}</div>

      {entries.length === 0 ? (
        <div className="tv-panel-text">{emptyText}</div>
      ) : (
        <>
          <TvRow className="tv-row-scroll" style={{ display: "flex", gap: 14, alignItems: "flex-end", padding: "8px 0" }}>
            {entries.map((e, i) => {
              const isActive = i === selected;
              const img = isActive ? e.backdrop || e.poster : e.poster;
              return (
                <TvFocusable
                  key={e.key}
                  autoFocus={autoFocusFirst && i === 0}
                  onFocus={() => setSelected(i)}
                  onClick={e.onPlay}
                  className="tv-card"
                  style={{
                    padding: 0,
                    background: "#141414",
                    position: "relative",
                    overflow: "hidden",
                    borderRadius: 8,
                    flex: "0 0 auto",
                    width: isActive ? 480 : 180,
                    height: 270,
                    backgroundImage: img ? `url(${img})` : "linear-gradient(135deg,#222,#111)",
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                  aria-label={e.title}
                >
                  {isActive && (
                    <span
                      style={{
                        position: "absolute", left: 16, bottom: 16,
                        display: "inline-flex", alignItems: "center", gap: 8,
                        background: "rgba(255,255,255,0.95)", color: "#000",
                        borderRadius: 4, padding: "6px 14px", fontSize: 15, fontWeight: 900,
                      }}
                    >
                      <Play size={16} fill="#000" /> Play
                    </span>
                  )}
                  {!!e.progressPct && (
                    <span className="tv-cw-bar" style={{ position: "absolute", left: 0, right: 0, bottom: 0, borderRadius: 0 }}>
                      <div style={{ width: `${e.progressPct}%` }} />
                    </span>
                  )}
                </TvFocusable>
              );
            })}
          </TvRow>

          <div style={{ marginTop: 18, maxWidth: 900 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#e5e5e5" }}>
              {[active.title, ...active.meta].map((m, i) => (
                <span key={i}>
                  {i > 0 && <span style={{ color: "#750a12", margin: "0 10px" }}>•</span>}
                  {m}
                </span>
              ))}
            </div>
            {active.description && (
              <p className="tv-panel-text" style={{ marginTop: 10 }}>{active.description}</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

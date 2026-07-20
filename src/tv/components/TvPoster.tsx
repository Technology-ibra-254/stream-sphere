import { PlexHDSearchItem } from "@/services/plexhd";
import { TvFocusable } from "./Focusable";

export function TvPoster({
  item,
  onSelect,
  autoFocus,
}: {
  item: PlexHDSearchItem;
  onSelect: (item: PlexHDSearchItem) => void;
  autoFocus?: boolean;
}) {
  const bg = item.imageUrl ? `url(${item.imageUrl})` : "linear-gradient(135deg,#222,#111)";
  return (
    <TvFocusable
      autoFocus={autoFocus}
      onClick={() => onSelect(item)}
      className="tv-card"
      style={{ padding: 0, background: "transparent", display: "flex", flexDirection: "column" }}
      aria-label={item.title}
    >
      <div className="tv-poster" style={{ backgroundImage: bg }} />
      <div className="tv-poster-title" style={{ width: 220 }}>
        {item.title.length > 26 ? item.title.slice(0, 24) + "…" : item.title}
      </div>
    </TvFocusable>
  );
}

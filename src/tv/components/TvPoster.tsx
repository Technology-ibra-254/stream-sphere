import { PlexHDSearchItem } from "@/services/plexhd";
import { TvFocusable } from "./Focusable";
import { Download, Star } from "lucide-react";

export function TvPoster({
  item,
  onSelect,
  autoFocus,
  showDownload,
  onDownload,
}: {
  item: PlexHDSearchItem;
  onSelect: (item: PlexHDSearchItem) => void;
  autoFocus?: boolean;
  showDownload?: boolean;
  onDownload?: (item: PlexHDSearchItem) => void;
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
      <div className="tv-poster" style={{ backgroundImage: bg }}>
        {item.imdbRatingValue && (
          <span className="tv-poster-rating">
            <Star size={12} fill="#750a12" color="#750a12" /> {item.imdbRatingValue}
          </span>
        )}
        {showDownload && (
          <span
            className="tv-poster-download"
            role="presentation"
            onClick={(e) => {
              e.stopPropagation();
              onDownload?.(item);
            }}
          >
            <Download size={16} />
          </span>
        )}
      </div>
      <div className="tv-poster-title" style={{ width: 220 }}>
        {item.title.length > 26 ? item.title.slice(0, 24) + "…" : item.title}
      </div>
    </TvFocusable>
  );
}

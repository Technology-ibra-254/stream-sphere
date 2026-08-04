import { PlexHDSearchItem } from "@/services/plexhd";
import { usePlexByGenre } from "@/hooks/use-plexhd";
import { CATEGORIES, type CategoryDef } from "@/components/CategoriesSheet";
import { PROVIDERS } from "@/lib/providers";
import { TvFocusable } from "../components/Focusable";

function CategoryTile({
  cat,
  index,
  onOpen,
}: {
  cat: CategoryDef;
  index: number;
  onOpen: (kind: string) => void;
}) {
  const { data } = usePlexByGenre(cat.type, cat.genre, 1);
  const art = (data as PlexHDSearchItem[] | undefined)?.[0]?.imageUrl;

  return (
    <TvFocusable
      autoFocus={index === 0}
      className="tv-cat-tile"
      onClick={() => onOpen(`genre:${cat.type}:${cat.genre}`)}
      style={{
        backgroundImage: art
          ? `linear-gradient(to top, rgba(0,0,0,0.88), rgba(0,0,0,0.25)), url(${art})`
          : "linear-gradient(135deg,#2a0a0e,#0b0b0b)",
      }}
    >
      <span className="tv-cat-label">{cat.label}</span>
      <span className="tv-cat-sub">{cat.type === 2 ? "Series" : "Movies"}</span>
    </TvFocusable>
  );
}

/** Netflix-style category browser for the TV shell. */
export default function TvCategories({ onOpen }: { onOpen: (kind: string) => void }) {
  return (
    <div style={{ padding: "96px 0 96px" }}>
      <h1 className="tv-row-title" style={{ fontSize: 40, marginBottom: 20 }}>
        Categories
      </h1>
      <div className="tv-cat-grid">
        {CATEGORIES.map((c, i) => (
          <CategoryTile key={`${c.label}-${c.type}`} cat={c} index={i} onOpen={onOpen} />
        ))}
      </div>

      <h2 className="tv-row-title" style={{ fontSize: 30, margin: "48px 0 20px" }}>
        Networks
      </h2>
      <div className="tv-cat-grid">
        {PROVIDERS.map((p) => (
          <TvFocusable
            key={p.id}
            className="tv-cat-tile tv-net-tile"
            onClick={() => onOpen(`provider:${p.id}`)}
          >
            <span style={{ color: p.color, fontSize: 26, fontWeight: 900, letterSpacing: 1 }}>
              {p.wordmark}
            </span>
          </TvFocusable>
        ))}
      </div>
    </div>
  );
}

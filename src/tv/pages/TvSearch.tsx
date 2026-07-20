import { useEffect, useState } from "react";
import { plexhd, PlexHDSearchItem } from "@/services/plexhd";
import { TvFocusable } from "../components/Focusable";
import { TvPoster } from "../components/TvPoster";
import { Search } from "lucide-react";

export default function TvSearch({
  onOpen,
}: {
  onOpen: (item: PlexHDSearchItem) => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PlexHDSearchItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    const id = window.setTimeout(async () => {
      setLoading(true);
      try {
        const r = await plexhd.search(q.trim());
        setResults((r.items || []).slice(0, 40));
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [q]);

  return (
    <div style={{ padding: "48px 32px 96px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
        <Search size={32} color="#fff" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search movies and series"
          className="tv-focusable"
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.08)",
            border: "none",
            outline: "none",
            color: "#fff",
            fontSize: 28,
            fontWeight: 700,
            padding: "20px 24px",
            borderRadius: 10,
          }}
        />
      </div>
      {loading && <div style={{ fontSize: 18, color: "#888" }}>Searching…</div>}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, 220px)",
          gap: 24,
        }}
      >
        {results.map((it) => (
          <TvFocusable
            key={it.subjectId}
            onClick={() => onOpen(it)}
            className="tv-card"
            style={{ padding: 0, background: "transparent" }}
          >
            <TvPoster item={it} onSelect={onOpen} />
          </TvFocusable>
        ))}
      </div>
    </div>
  );
}

import { User } from "lucide-react";
import type { PlexHDStar } from "@/services/plexhd";

interface Props {
  cast: PlexHDStar[];
}

const PlexCastRow = ({ cast }: Props) => {
  if (!cast?.length) return null;
  // De-dupe by staffId (API sometimes returns same actor twice for two roles)
  const seen = new Set<string>();
  const unique = cast.filter((c) => {
    const k = `${c.staffId}-${c.character || ""}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return (
    <section className="mt-10">
      <h3 className="text-lg sm:text-xl font-black text-foreground mb-4 tracking-tight">Cast</h3>
      <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 -mx-4 sm:-mx-6 px-4 sm:px-6">
        {unique.slice(0, 24).map((c) => (
          <div key={`${c.staffId}-${c.character}`} className="flex-shrink-0 w-24 text-center">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-secondary mb-2 flex items-center justify-center ring-1 ring-border shadow">
              {c.avatarUrl ? (
                <img
                  src={c.avatarUrl}
                  alt={c.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-9 w-9 text-muted-foreground" />
              )}
            </div>
            <p className="text-[12px] font-extrabold text-foreground leading-tight line-clamp-2">
              {c.name}
            </p>
            {c.character && (
              <p className="text-[11px] text-muted-foreground leading-tight line-clamp-1 mt-0.5">
                {c.character}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default PlexCastRow;

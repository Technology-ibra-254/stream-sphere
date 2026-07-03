import { useMovieCredits, useTVCredits } from "@/hooks/use-tmdb";
import { posterUrl } from "@/lib/tmdb";
import { User } from "lucide-react";

interface CastRowProps {
  id: string;
  type: "movie" | "tv";
}

const CastRow = ({ id, type }: CastRowProps) => {
  const movieQ = useMovieCredits(type === "movie" ? id : "");
  const tvQ = useTVCredits(type === "tv" ? id : "");
  const cast = (type === "movie" ? movieQ.data?.cast : tvQ.data?.cast) || [];
  if (!cast.length) return null;

  return (
    <div className="mt-8">
      <h3 className="text-lg font-extrabold text-foreground mb-3">Cast</h3>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-5 px-5">
        {cast.slice(0, 20).map((c) => (
          <div key={c.id} className="flex-shrink-0 w-20 text-center">
            <div className="w-20 h-20 rounded-full overflow-hidden bg-secondary mb-1.5 flex items-center justify-center">
              {c.profile_path ? (
                <img
                  src={posterUrl(c.profile_path, "w185")}
                  alt={c.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-8 w-8 text-muted-foreground" />
              )}
            </div>
            <p className="text-[11px] font-bold text-foreground leading-tight truncate">{c.name}</p>
            <p className="text-[10px] text-muted-foreground leading-tight truncate">{c.character}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CastRow;

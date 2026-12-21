import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PROVIDERS } from "@/lib/providers";

/**
 * Network strip shown under the hero — Netflix, Disney+, Prime Video, etc.
 * Tapping a tile opens that network's movies & series.
 */
const ProvidersRow = () => {
  const navigate = useNavigate();

  return (
    <section className="home-shelf mx-auto max-w-[1600px] px-4 pt-4 sm:px-7 sm:pt-5">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="text-[18px] font-bold tracking-tight text-foreground sm:text-[21px]">
          Browse by Network
        </h2>
      </div>

      <div className="flex gap-2.5 overflow-x-auto scrollbar-hide pb-2 sm:gap-3">
        {PROVIDERS.map((p) => (
          <button
            key={p.id}
            onClick={() => navigate(`/browse?provider=${p.id}`)}
            aria-label={`Browse ${p.name}`}
            className={`group relative flex h-[76px] w-36 flex-shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-[4px] ${p.bg} border border-border/70 shadow-sm transition-all duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-white/10 sm:h-[84px] sm:w-44`}
          >
            <span
              className={`whitespace-nowrap text-[15px] transition-colors group-hover:text-white sm:text-base ${p.font}`}
              style={{ color: p.color }}
            >
              {p.wordmark}
            </span>
            <span
              className="flex items-center gap-1 text-[10px] font-bold opacity-70 transition-opacity group-hover:opacity-100"
              style={{ color: p.color }}
            >
              Explore titles <ArrowRight className="h-3 w-3" />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

export default ProvidersRow;

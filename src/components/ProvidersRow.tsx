import { useNavigate } from "react-router-dom";
import { ArrowRight, MonitorPlay } from "lucide-react";
import { PROVIDERS } from "@/lib/providers";

/**
 * Network strip shown under the hero — Netflix, Disney+, Prime Video, etc.
 * Tapping a tile opens that network's movies & series.
 */
const ProvidersRow = () => {
  const navigate = useNavigate();

  return (
    <section className="home-shelf mx-auto max-w-[1600px] px-4 pt-5 sm:px-7 sm:pt-7">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
          <MonitorPlay className="h-5 w-5" />
        </span>
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-primary">Explore collections</p>
          <h2 className="text-lg font-black tracking-tight text-foreground sm:text-[22px]">
            Browse by Network
          </h2>
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 sm:gap-4">
        {PROVIDERS.map((p) => (
          <button
            key={p.id}
            onClick={() => navigate(`/browse?provider=${p.id}`)}
            aria-label={`Browse ${p.name}`}
            className={`group relative flex h-[82px] w-40 flex-shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl ${p.bg} border border-border/70 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-white/10 sm:h-[92px] sm:w-48`}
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

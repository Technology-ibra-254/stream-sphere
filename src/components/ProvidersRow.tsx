import { useNavigate } from "react-router-dom";
import { MonitorPlay } from "lucide-react";
import { PROVIDERS } from "@/lib/providers";

/**
 * Network strip shown under the hero — Netflix, Disney+, Prime Video, etc.
 * Tapping a tile opens that network's movies & series.
 */
const ProvidersRow = () => {
  const navigate = useNavigate();

  return (
    <section className="px-4 sm:px-6 max-w-7xl mx-auto pt-2">
      <div className="flex items-center gap-2 mb-3">
        <MonitorPlay className="h-5 w-5 text-primary" />
        <h2 className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight">
          Browse by Network
        </h2>
      </div>

      <div className="flex gap-3 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-1 sm:mx-0 sm:px-0">
        {PROVIDERS.map((p) => (
          <button
            key={p.id}
            onClick={() => navigate(`/browse?provider=${p.id}`)}
            aria-label={p.name}
            style={{ boxShadow: `0 0 0 1.5px ${p.color}` }}
            className={`group relative flex-shrink-0 h-20 w-32 sm:h-24 sm:w-40 rounded-xl ${p.bg} ring-1 ring-white/15 hover:ring-white/50 transition-all hover:scale-[1.04] flex items-center justify-center overflow-hidden`}
          >
            <span
              className={`text-[15px] sm:text-lg ${p.font} whitespace-nowrap`}
              style={{ color: p.color }}
            >
              {p.wordmark}
            </span>
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        ))}
      </div>
    </section>
  );
};

export default ProvidersRow;

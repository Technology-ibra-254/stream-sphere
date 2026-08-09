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

      <div className="flex gap-3 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-3 sm:mx-0 sm:px-0">
        {PROVIDERS.map((p) => (
          <button
            key={p.id}
            onClick={() => navigate(`/browse?provider=${p.id}`)}
            aria-label={`Browse ${p.name}`}
            className={`group flex flex-shrink-0 items-center justify-center h-[64px] w-36 sm:h-[72px] sm:w-48 rounded-[3px] ${p.bg} border transition-colors duration-200 hover:brightness-110 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
          >
            <span
              className={`text-[15px] sm:text-base ${p.font} whitespace-nowrap transition-colors group-hover:text-white`}
              style={{ color: p.color }}
            >
              {p.wordmark}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

export default ProvidersRow;

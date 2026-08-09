import { useNavigate } from "react-router-dom";
import { MonitorPlay, ChevronRight } from "lucide-react";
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
            style={{
              borderColor: `${p.color}66`,
              boxShadow: `0 6px 22px -12px ${p.color}aa, inset 0 1px 0 rgba(255,255,255,0.06)`,
            }}
            className={`group relative flex-shrink-0 h-[74px] w-40 sm:h-[86px] sm:w-52 rounded-[10px] border ${p.bg} overflow-hidden transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
          >
            {/* brand glow bloom */}
            <span
              className="pointer-events-none absolute -top-10 left-1/2 h-24 w-32 -translate-x-1/2 rounded-full blur-2xl opacity-25 transition-opacity duration-300 group-hover:opacity-50"
              style={{ background: p.color }}
            />
            {/* diagonal sheen */}
            <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-all duration-500 group-hover:left-[110%] group-hover:opacity-100" />

            {/* wordmark */}
            <span className="relative flex h-full w-full items-center justify-center px-3">
              <span
                className={`text-[15px] sm:text-lg ${p.font} whitespace-nowrap transition-transform duration-300 group-hover:-translate-y-1`}
                style={{ color: p.color, textShadow: `0 0 18px ${p.color}55` }}
              >
                {p.wordmark}
              </span>
            </span>

            {/* hover CTA */}
            <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-0.5 pb-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/75 opacity-0 translate-y-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
              Explore <ChevronRight className="h-3 w-3" />
            </span>

            {/* bottom brand bar */}
            <span
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
              style={{ background: `linear-gradient(90deg, ${p.color}, transparent)` }}
            />
          </button>
        ))}
      </div>
    </section>
  );
};

export default ProvidersRow;

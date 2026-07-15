import { Link } from "react-router-dom";
import { Crown, ChevronRight } from "lucide-react";
import { useSubscription } from "@/hooks/use-subscription";

/**
 * Home banner promoting Premium. Hidden for users who are already active.
 * Matches the reference design: dark card, glowing crown, red CTA.
 */
const GoPremiumBanner = () => {
  const { active, loading } = useSubscription();
  if (loading || active) return null;

  return (
    <div className="px-4 sm:px-6 max-w-7xl mx-auto pt-4">
      <Link
        to="/premium"
        className="relative flex items-center gap-3 sm:gap-4 rounded-2xl p-3 sm:p-4 bg-gradient-to-br from-black/80 via-black/70 to-black/60 ring-1 ring-primary/40 shadow-lg shadow-black/50 overflow-hidden group"
      >
        {/* Ambient glow */}
        <span className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-primary/30 blur-3xl" />

        {/* Crown badge */}
        <span className="relative flex-shrink-0 h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-gradient-to-br from-red-500 via-orange-500 to-yellow-400 flex items-center justify-center shadow-lg shadow-primary/40">
          <Crown className="h-6 w-6 sm:h-7 sm:w-7 text-white fill-white/90" strokeWidth={2} />
        </span>

        {/* Copy */}
        <div className="relative flex-1 min-w-0">
          <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.14em] text-gradient-primary">
            Go Premium
          </p>
          <p className="mt-0.5 text-sm sm:text-base font-extrabold text-white leading-tight line-clamp-1">
            Download everything to your device gallery
          </p>
          <p className="text-[11px] sm:text-xs font-bold text-white/60 leading-snug line-clamp-1">
            Watch offline anytime, anywhere.
          </p>
        </div>

        {/* CTA */}
        <span className="relative flex-shrink-0 hidden xs:flex sm:flex items-center gap-1 bg-primary text-primary-foreground font-extrabold text-xs sm:text-sm px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg shadow-md shadow-primary/30 group-hover:opacity-90 transition-opacity">
          Go Premium
          <ChevronRight className="h-4 w-4" strokeWidth={3} />
        </span>
      </Link>
    </div>
  );
};

export default GoPremiumBanner;

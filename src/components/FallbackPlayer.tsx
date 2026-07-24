import { useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, ChevronRight, ChevronDown, Server } from "lucide-react";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { FALLBACK_PROVIDERS, type FallbackProviderArgs } from "@/services/fallback-providers";

interface Props extends FallbackProviderArgs {
  /** Optional message shown in the small "why fallback" chip. */
  reason?: string;
  /** Fired when user chooses "Try primary again" — parent should re-run its own loader. */
  onRetryPrimary?: () => void;
}

/**
 * Iframe-based backup player. Used automatically when the native PlexHD
 * source is unavailable/rate-limited. Tries each provider in order and
 * auto-advances if an iframe fails to load within 12s.
 */
const FallbackPlayer = ({ tmdbId, type, season, episode, reason, onRetryPrimary }: Props) => {
  const providers = FALLBACK_PROVIDERS;
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const timerRef = useRef<number | null>(null);

  const src = useMemo(
    () => providers[idx]?.buildUrl({ tmdbId, type, season, episode }) ?? "",
    [providers, idx, tmdbId, type, season, episode],
  );

  const next = () => {
    setIdx((i) => (i + 1 < providers.length ? i + 1 : 0));
    setLoading(true);
  };

  // Auto-advance if the iframe never fires `load` within 12s.
  useEffect(() => {
    if (!loading) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (idx + 1 < providers.length) next();
    }, 12000) as unknown as number;
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, loading]);

  // Reset when the underlying title/episode changes.
  useEffect(() => {
    setIdx(0);
    setLoading(true);
  }, [tmdbId, type, season, episode]);

  const current = providers[idx];

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-black">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-black/80 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <Server className="h-4 w-4 text-white shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">Backup source · {current?.name}</p>
            {reason && <p className="text-[10px] text-white/60 truncate">{reason}</p>}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onRetryPrimary && (
            <button
              type="button"
              onClick={onRetryPrimary}
              className="flex items-center gap-1 rounded-md bg-white/10 hover:bg-white/20 px-2 py-1 text-[11px] font-semibold text-white"
              title="Try primary source again"
            >
              <RefreshCw className="h-3 w-3" /> Primary
            </button>
          )}
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            className="flex items-center gap-1 rounded-md bg-white/10 hover:bg-white/20 px-2 py-1 text-[11px] font-semibold text-white"
          >
            Servers <ChevronDown className={`h-3 w-3 transition-transform ${pickerOpen ? "rotate-180" : ""}`} />
          </button>
          <button
            type="button"
            onClick={next}
            className="flex items-center gap-1 rounded-md bg-primary hover:bg-primary/90 px-2 py-1 text-[11px] font-semibold text-primary-foreground"
          >
            Next <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Server picker */}
      {pickerOpen && (
        <div className="max-h-40 overflow-y-auto bg-black/90 backdrop-blur-md border-b border-white/10 px-2 py-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {providers.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { setIdx(i); setLoading(true); setPickerOpen(false); }}
              className={`text-left rounded-md border px-2 py-1.5 text-[11px] transition ${
                i === idx
                  ? "border-primary bg-primary/20 text-white"
                  : "border-white/10 bg-white/5 text-white/80 hover:bg-white/10"
              }`}
            >
              <div className="font-bold">{p.name}</div>
              {p.hint && <div className="text-[10px] text-white/50">{p.hint}</div>}
            </button>
          ))}
        </div>
      )}

      {/* Iframe */}
      <div className="relative flex-1 bg-black">
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black">
            <LoadingSpinner size="lg" variant="primary" />
            <p className="text-xs text-white/60">Connecting to {current?.name}…</p>
          </div>
        )}
        <iframe
          key={src}
          src={src}
          title={`Backup source ${current?.name}`}
          className="absolute inset-0 h-full w-full border-0"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="no-referrer"
          onLoad={() => setLoading(false)}
        />
      </div>
    </div>
  );
};

export default FallbackPlayer;

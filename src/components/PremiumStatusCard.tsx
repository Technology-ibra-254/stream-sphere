import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "@/hooks/use-subscription";
import { planLabel, getPlan, type PlanId } from "@/lib/pricing";
import { useLocalPrice } from "@/hooks/use-local-price";

const fmtDate = (iso: string | null) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch { return "—"; }
};

interface Props {
  /** When true, renders a compact one-line summary intended for the Premium page. */
  variant?: "full" | "banner";
}

/**
 * Premium status card. Shows plan, localized reference price, expiry date
 * and ad status. Used on /me (full) and /premium (banner).
 */
export const PremiumStatusCard = ({ variant = "full" }: Props) => {
  const { role, plan, active, startedAt, expiry, daysRemaining, loading } = useSubscription();
  const navigate = useNavigate();
  const isPremium = active;
  const planId = (isPremium ? plan : "free") as PlanId | "free";
  const planData = isPremium && planId !== "free" ? getPlan(planId as PlanId) : null;
  const planPrice = useLocalPrice(planData?.priceKes ?? 0);
  const startingPrice = useLocalPrice(60);

  if (loading || role === "guest") return null;

  const totalDays = planData?.durationDays ?? 0;
  const pct = totalDays > 0 ? Math.min(100, Math.max(0, ((totalDays - daysRemaining) / totalDays) * 100)) : 0;

  if (variant === "banner") {
    if (!isPremium) return null;
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-5 border border-green-600/30 bg-white p-4 text-foreground sm:p-5 dark:border-green-500/40 dark:bg-[#111611] dark:text-white"
      >
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <p className="text-base font-black text-foreground dark:text-white">You're on {planLabel(planId)}</p>
          <span className="bg-green-500/15 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-green-800 dark:bg-green-500/20 dark:text-green-300">Active</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs sm:grid-cols-4">
          <Chip label="Est. plan price" value={planData && planPrice.ready ? planPrice.display : "—"} />
          <Chip label="Ends" value={fmtDate(expiry)} />
          <Chip label="Days left" value={String(daysRemaining)} />
          <Chip label="Ads" value="Disabled" />
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground dark:text-white/50">
          No auto-renew; you'll get a reminder before {fmtDate(expiry)}.
        </p>
      </motion.div>
    );
  }

  return (
    <div className="me-account-card keep-dark relative mb-6 isolate overflow-hidden border border-white/10 bg-[#101113] text-white">
      <img src="/iblix-premium-card.svg" alt="" aria-hidden="true" className="me-account-art absolute inset-0 -z-20 h-full w-full object-cover object-[68%_center]" />
      <div className="me-account-overlay absolute inset-0 -z-10 bg-gradient-to-r from-[#101113] via-[#101113]/95 to-[#101113]/50" />
      <div className="relative p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-red-300">Your iBlix plan</p>
            <h2 className="mt-1 text-xl font-black sm:text-2xl">{planLabel(planId)}</h2>
          </div>
          <span className={`border px-2.5 py-1 text-[10px] font-black uppercase tracking-widest ${isPremium ? "border-emerald-300/50 bg-[#102018] text-emerald-200" : "border-white/20 bg-[#171719] text-white/70"}`}>
            {isPremium ? "Active" : "Not active"}
          </span>
        </div>

        {isPremium ? (
          <div className="mt-5 max-w-xl">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">Access ends</p>
                <p className="mt-0.5 text-base font-bold">{fmtDate(expiry)}</p>
              </div>
              <p className="text-xs font-semibold text-white/65">{daysRemaining} days remaining</p>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden bg-black/70">
              <div className="h-full bg-[#E1262F]" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-y border-white/15 py-3 text-xs sm:grid-cols-3">
              <div><p className="text-[9px] font-bold uppercase tracking-wider text-white/45">Started</p><p className="mt-0.5 font-semibold">{fmtDate(startedAt)}</p></div>
              <div><p className="text-[9px] font-bold uppercase tracking-wider text-white/45">Est. plan price</p><p className="mt-0.5 font-semibold">{planData ? `${planPrice.ready ? planPrice.display : "—"} · ${planData.durationDays} days` : "—"}</p></div>
              <div><p className="text-[9px] font-bold uppercase tracking-wider text-white/45">Ads</p><p className="mt-0.5 font-semibold">Disabled</p></div>
            </div>
            <p className="mt-2 text-[10px] text-white/45">Local-currency prices are estimates based on current exchange rates.</p>
            <p className="mt-3 text-[11px] text-white/55">No auto-renew. We&apos;ll remind you before your access ends.</p>
          </div>
        ) : (
          <div className="mt-4 max-w-lg">
            <p className="text-sm leading-relaxed text-white/75">Make movie night yours with Premium: download titles for offline viewing, watch in Full HD, and enjoy fewer interruptions.</p>
            <p className="mt-2 text-xs font-semibold text-white/55">
              Plans start at {startingPrice.ready ? startingPrice.display : "KES 60"} for 2 weeks. Your plan does not auto-renew.
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            onClick={() => navigate("/premium")}
            className="flex min-h-11 flex-1 items-center justify-center bg-[#E1262F] px-4 text-sm font-black text-white hover:bg-[#c91f28]"
          >
            {isPremium ? "Renew Premium" : "Explore Premium plans"}
            <span aria-hidden="true" className="ml-2 text-lg leading-none">→</span>
          </button>
          {isPremium && (
            <button
              onClick={() => navigate("/premium")}
              className="min-h-11 border border-white/25 bg-[#171719] px-4 text-sm font-bold text-white/90 hover:bg-[#252525]"
            >
              Change plan
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const Chip = ({ label, value }: { label: string; value: string }) => (
  <div className="border-l border-white/20 pl-2">
    <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground dark:text-white/45">{label}</p>
    <p className="truncate text-xs font-bold text-foreground dark:text-white">{value}</p>
  </div>
);

export default PremiumStatusCard;

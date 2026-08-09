import { motion } from "framer-motion";
import { Crown, Sparkles, Calendar, BadgeCheck, ShieldOff, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "@/hooks/use-subscription";
import { planLabel, getPlan, formatMoney, type PlanId } from "@/lib/pricing";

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
 * Premium status card. Shows plan, amount charged, renewal (expiry) date
 * and ad status. Used on /me (full) and /premium (banner).
 */
export const PremiumStatusCard = ({ variant = "full" }: Props) => {
  const { role, plan, active, startedAt, expiry, daysRemaining, loading } = useSubscription();
  const navigate = useNavigate();

  if (loading || role === "guest") return null;

  const isPremium = active;
  const planId = (isPremium ? plan : "free") as PlanId | "free";
  const planData = isPremium && planId !== "free" ? getPlan(planId as PlanId) : null;
  const totalDays = planData?.durationDays ?? 0;
  const pct = totalDays > 0 ? Math.min(100, Math.max(0, ((totalDays - daysRemaining) / totalDays) * 100)) : 0;

  if (variant === "banner") {
    if (!isPremium) return null;
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-5 rounded-2xl border border-green-500/40 bg-secondary p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <div
            className="keep-white h-11 w-11 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg, hsl(357 74% 50%), hsl(357 74% 42%))" }}
          >
            <BadgeCheck className="h-6 w-6 text-white" strokeWidth={2.4} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <p className="text-base font-black text-foreground">You're on {planLabel(planId)}</p>
              <span className="text-[10px] uppercase tracking-widest font-black bg-green-500/20 text-green-600 dark:text-green-300 px-1.5 py-0.5 rounded">Active</span>
            </div>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <Chip label="Amount" value={planData ? formatMoney(planData.priceKes, "KES") : "—"} />
              <Chip label="Renews" value={fmtDate(expiry)} />
              <Chip label="Days left" value={String(daysRemaining)} />
              <Chip label="Ads" value="Disabled" icon={ShieldOff} />
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              No auto-renew — you'll get a reminder before {fmtDate(expiry)}.
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mb-6 rounded-[3px] border border-white/10 bg-neutral-900 overflow-hidden">
      {/* Header row */}
      <div className="flex items-center gap-3 px-4 pt-4">
        <div className={`h-9 w-9 rounded-[3px] flex items-center justify-center ${isPremium ? "bg-primary" : "bg-white/10"}`}>
          {isPremium
            ? <Crown className="h-[18px] w-[18px] text-white" strokeWidth={2} />
            : <Sparkles className="h-[18px] w-[18px] text-white/60" strokeWidth={2} />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/40 font-bold">Your plan</p>
          <p className="text-[16px] font-bold text-white truncate">{planLabel(planId)}</p>
        </div>
        <span
          className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-[3px] ${
            isPremium ? "bg-primary text-white" : "bg-white/10 text-white/60"
          }`}
        >
          {isPremium ? "Active" : "Inactive"}
        </span>
      </div>

      {isPremium ? (
        <div className="px-4 pt-4">
          {/* Renewal + days left */}
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/40 font-bold">Renews on</p>
              <p className="text-[14px] font-semibold text-white mt-0.5">{fmtDate(expiry)}</p>
            </div>
            <p className="text-[12px] text-white/50">{daysRemaining} days left</p>
          </div>

          <div className="mt-2.5 h-[3px] w-full bg-white/15 overflow-hidden rounded-full">
            <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
          </div>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-white/45">
            <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> Started {fmtDate(startedAt)}</span>
            {planData && (
              <span className="inline-flex items-center gap-1"><BadgeCheck className="h-3 w-3" /> {formatMoney(planData.priceKes, "KES")} · {planData.durationDays} days</span>
            )}
            <span className="inline-flex items-center gap-1"><ShieldOff className="h-3 w-3" /> Ads disabled</span>
          </div>
          <p className="mt-2 text-[11px] text-white/35">No auto-renew — we'll remind you before it ends.</p>
        </div>
      ) : (
        <div className="px-4 pt-3">
          <p className="text-[13px] text-white/60 leading-snug">
            Upgrade to watch ad-free in 1080p and download titles to watch offline.
          </p>
        </div>
      )}

      <div className="p-4 pt-4 flex gap-2">
        <button
          onClick={() => navigate("/premium")}
          className="flex-1 h-10 rounded-[3px] bg-primary text-white text-[14px] font-bold active:opacity-90 inline-flex items-center justify-center gap-1.5"
        >
          {isPremium ? "Renew Plan" : "Upgrade to Premium"}
          <ChevronRight className="h-4 w-4" />
        </button>
        {isPremium && (
          <button
            onClick={() => navigate("/premium")}
            className="h-10 px-4 rounded-[3px] border border-white/25 text-[13px] font-semibold text-white/85 active:bg-white/10"
          >
            Change
          </button>
        )}
      </div>
    </div>
  );
};

const Meta = ({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) => (
  <div className="rounded-lg bg-muted px-2 py-2">
    <div className="flex items-center gap-1 text-[10px] uppercase text-muted-foreground font-bold tracking-wider mb-0.5">
      <Icon className="h-3 w-3" /> {label}
    </div>
    <p className="text-xs font-bold text-foreground truncate">{value}</p>
  </div>
);

const Chip = ({ label, value, icon: Icon }: { label: string; value: string; icon?: React.ElementType }) => (
  <div className="rounded-lg bg-muted border border-border px-2 py-1.5">
    <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-bold">{label}</p>
    <p className="text-xs font-bold text-foreground truncate flex items-center gap-1">
      {Icon && <Icon className="h-3 w-3" />} {value}
    </p>
  </div>
);

export default PremiumStatusCard;


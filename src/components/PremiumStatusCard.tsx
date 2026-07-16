import { motion } from "framer-motion";
import { Crown, Sparkles, Clock, Calendar, BadgeCheck, ShieldOff } from "lucide-react";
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
        className="mb-5 rounded-2xl border border-green-500/30 bg-gradient-to-br from-green-500/10 via-white/[0.03] to-yellow-500/10 p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <div
            className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg, hsl(0 85% 55%), hsl(20 95% 55%) 55%, hsl(45 100% 55%))" }}
          >
            <BadgeCheck className="h-6 w-6 text-white" strokeWidth={2.4} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <p className="text-base font-black text-white">You're on {planLabel(planId)}</p>
              <span className="text-[10px] uppercase tracking-widest font-black bg-green-500/20 text-green-300 px-1.5 py-0.5 rounded">Active</span>
            </div>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <Chip label="Amount" value={planData ? formatMoney(planData.priceKes, "KES") : "—"} />
              <Chip label="Renews" value={fmtDate(expiry)} />
              <Chip label="Days left" value={String(daysRemaining)} />
              <Chip label="Ads" value="Disabled" icon={ShieldOff} />
            </div>
            <p className="text-[11px] text-white/50 mt-2">
              No auto-renew — you'll get a reminder before {fmtDate(expiry)}.
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative mb-6 rounded-2xl overflow-hidden border border-white/10 bg-neutral-900/80"
    >
      <div
        className="h-1"
        style={{ background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%), hsl(45 100% 55%))" }}
      />
      <div className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center"
            style={{ background: isPremium
              ? "linear-gradient(135deg, hsl(0 85% 55%), hsl(20 95% 55%) 55%, hsl(45 100% 55%))"
              : "rgba(255,255,255,0.08)" }}
          >
            {isPremium
              ? <Crown className="h-5 w-5 text-white" strokeWidth={2.4} />
              : <Sparkles className="h-5 w-5 text-white/70" strokeWidth={2.4} />
            }
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold">Membership</p>
            <p className="text-base font-black text-white truncate">{planLabel(planId)}</p>
          </div>
          <span
            className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-md ${
              isPremium ? "bg-green-500/15 text-green-400" : "bg-white/10 text-white/70"
            }`}
          >
            {isPremium ? "Active" : "Inactive"}
          </span>
        </div>

        {isPremium && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              <Meta icon={Calendar} label="Started" value={fmtDate(startedAt)} />
              <Meta icon={Clock} label="Renews" value={fmtDate(expiry)} />
              <Meta icon={Sparkles} label="Days left" value={String(daysRemaining)} />
              <Meta icon={ShieldOff} label="Ads" value="Disabled" />
            </div>
            {planData && (
              <p className="text-[11px] text-white/50 mb-2">
                Paid <span className="text-white font-bold">{formatMoney(planData.priceKes, "KES")}</span> · Access for {planData.durationDays} days · No auto-renew
              </p>
            )}
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mb-3">
              <div
                className="h-full"
                style={{
                  width: `${pct}%`,
                  background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%), hsl(45 100% 55%))",
                }}
              />
            </div>
          </>
        )}

        <button
          onClick={() => navigate("/premium")}
          className="w-full h-10 rounded-xl font-bold text-white text-sm"
          style={{ background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%) 50%, hsl(45 100% 55%))" }}
        >
          {isPremium ? "Renew Subscription" : "Upgrade to Premium"}
        </button>
      </div>
    </motion.div>
  );
};

const Meta = ({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) => (
  <div className="rounded-lg bg-white/5 px-2 py-2">
    <div className="flex items-center gap-1 text-[10px] uppercase text-white/50 font-bold tracking-wider mb-0.5">
      <Icon className="h-3 w-3" /> {label}
    </div>
    <p className="text-xs font-bold text-white truncate">{value}</p>
  </div>
);

const Chip = ({ label, value, icon: Icon }: { label: string; value: string; icon?: React.ElementType }) => (
  <div className="rounded-lg bg-black/30 border border-white/5 px-2 py-1.5">
    <p className="text-[9px] uppercase tracking-wider text-white/50 font-bold">{label}</p>
    <p className="text-xs font-bold text-white truncate flex items-center gap-1">
      {Icon && <Icon className="h-3 w-3" />} {value}
    </p>
  </div>
);

export default PremiumStatusCard;


import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, Check, Crown, Download, WifiOff, Film,
  MonitorPlay, Zap, X,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import CheckoutSheet from "@/components/CheckoutSheet";
import PremiumStatusCard from "@/components/PremiumStatusCard";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";
import { useLocalPrice } from "@/hooks/use-local-price";
import { PREMIUM_PLANS, formatMoney, type PlanId, type PremiumPlan } from "@/lib/pricing";

const BENEFITS = [
  { icon: Download, label: "Unlimited Downloads" },
  { icon: WifiOff, label: "Watch Offline Anywhere" },
  { icon: Film, label: "HD Downloads" },
  { icon: MonitorPlay, label: "Full HD (1080p)" },
  { icon: Zap, label: "4K (when available)" },
  { icon: Crown, label: "No Ads, Ever" },
];

const COMPARE_ROWS: { label: string; free: boolean; premium: boolean }[] = [
  { label: "Watch movies & TV online", free: true, premium: true },
  { label: "Search all content", free: true, premium: true },
  { label: "Download to device", free: false, premium: true },
  { label: "Watch offline", free: false, premium: true },
  { label: "HD & Full HD downloads", free: false, premium: true },
  { label: "4K when available", free: false, premium: true },
];

const Premium = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { active, plan: currentPlan } = useSubscription();
  const [selected, setSelected] = useState<PlanId | null>(null);

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      <Navbar />

      <div className="pt-16 pb-32 px-4 sm:px-6 max-w-4xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-white/60 hover:text-white mb-3 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-white/10 mb-6"
        >
          <div
            aria-hidden
            className="absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(120% 80% at 0% 0%, hsl(0 85% 25% / 0.9), transparent 55%), radial-gradient(120% 80% at 100% 100%, hsl(45 100% 40% / 0.7), transparent 55%), linear-gradient(180deg, #1a1a1a, #0a0a0a)",
            }}
          />
          <div className="relative px-6 py-8 sm:px-10 sm:py-12">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-4 border border-white/10">
              <Crown className="h-3 w-3" /> iBlix Premium
            </div>
            <h1 className="text-3xl sm:text-5xl font-black leading-tight mb-3">
              Download once.<br />
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: "linear-gradient(90deg, hsl(0 85% 60%), hsl(20 95% 60%), hsl(45 100% 60%))" }}
              >
                Watch anywhere, offline.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-white/70 max-w-xl">
              Streaming is free for everyone. Premium unlocks unlimited downloads and full offline playback across every device you own.
            </p>

            {active && (
              <div className="mt-5 inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-green-500/40 bg-green-500/10">
                <Check className="h-4 w-4 text-green-400" />
                <span className="text-sm font-bold text-green-200">You're on Premium ({currentPlan.replace("premium_", "")})</span>
              </div>
            )}
          </div>
        </motion.section>

        {/* Active subscription banner */}
        <PremiumStatusCard variant="banner" />


        {/* Benefits */}
        <section className="mb-8">
          <h2 className="text-xl font-black mb-3">What you get</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {BENEFITS.map((b, i) => (
              <motion.div
                key={b.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3"
              >
                <div
                  className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: "linear-gradient(135deg, hsl(0 85% 55%), hsl(20 95% 55%) 55%, hsl(45 100% 55%))" }}
                >
                  <b.icon className="h-4 w-4 text-white" strokeWidth={2.4} />
                </div>
                <span className="text-xs sm:text-sm font-bold text-white/90">{b.label}</span>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Plans */}
        <section className="mb-8">
          <h2 className="text-xl font-black mb-3">Choose your plan</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PREMIUM_PLANS.map((p, i) => (
              <PlanCard
                key={p.id}
                plan={p}
                index={i}
                onSelect={() => {
                  if (!user) { navigate("/profile?mode=signin"); return; }
                  setSelected(p.id);
                }}
                current={active && currentPlan === p.id}
              />
            ))}
          </div>
          <p className="text-[11px] text-white/40 mt-3 text-center">
            Prices shown in KES with USD equivalent for international users — payment is processed in KES.
          </p>
        </section>

        {/* Comparison */}
        <section className="mb-6">
          <h2 className="text-xl font-black mb-3">Free vs Premium</h2>
          <div className="rounded-2xl border border-white/10 overflow-hidden">
            <div className="grid grid-cols-[1fr_80px_100px] text-[11px] uppercase tracking-widest text-white/50 font-bold bg-white/[0.03] px-4 py-3 border-b border-white/10">
              <span>Feature</span>
              <span className="text-center">Free</span>
              <span className="text-center">Premium</span>
            </div>
            {COMPARE_ROWS.map((r) => (
              <div key={r.label} className="grid grid-cols-[1fr_80px_100px] items-center px-4 py-3 border-b border-white/5 last:border-0">
                <span className="text-sm font-semibold text-white/90">{r.label}</span>
                <span className="flex justify-center">
                  {r.free ? <Check className="h-4 w-4 text-white/60" /> : <X className="h-4 w-4 text-white/25" />}
                </span>
                <span className="flex justify-center">
                  {r.premium
                    ? <Check className="h-4 w-4 text-green-400" />
                    : <X className="h-4 w-4 text-white/25" />}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <CheckoutSheet
        open={!!selected}
        onClose={() => setSelected(null)}
        planId={selected}
      />

      <BottomNav />
    </div>
  );
};

const PlanCard = ({ plan, index, onSelect, current }: {
  plan: PremiumPlan;
  index: number;
  onSelect: () => void;
  current: boolean;
}) => {
  const price = useLocalPrice(plan.priceKes);
  const highlight = plan.bestValue;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className={`relative rounded-2xl border p-5 flex flex-col ${
        highlight
          ? "border-transparent bg-gradient-to-br from-red-950/40 via-orange-950/30 to-yellow-950/30 shadow-lg"
          : "border-white/10 bg-white/[0.02]"
      }`}
    >
      {highlight && (
        <div
          aria-hidden
          className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{
            padding: 1,
            background: "linear-gradient(135deg, hsl(0 85% 55%), hsl(20 95% 55%), hsl(45 100% 55%))",
            WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />
      )}
      {highlight && (
        <span
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full text-black"
          style={{ background: "linear-gradient(90deg, hsl(20 95% 60%), hsl(45 100% 60%))" }}
        >
          Best Value
        </span>
      )}
      <div className="relative flex items-baseline justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-white/50 font-bold">{plan.label}</p>
          <p className="text-xs text-white/60 mt-0.5">{plan.tagline}</p>
        </div>
        {current && (
          <span className="text-[9px] font-black uppercase tracking-widest bg-green-500/20 text-green-300 px-1.5 py-0.5 rounded">
            Current
          </span>
        )}
      </div>
      <div className="relative mt-3">
        {price.isConverted && price.ready ? (
          <>
            <span className="text-3xl font-black text-white">{price.display}</span>
            <span className="text-xs text-white/50 ml-1">/ {plan.durationDays}d</span>
            <p className="text-[11px] text-white/40 mt-0.5">
              {formatMoney(plan.priceKes, "KES")} charged
            </p>
          </>
        ) : (
          <>
            <span className="text-3xl font-black text-white">{formatMoney(plan.priceKes, "KES")}</span>
            <span className="text-xs text-white/50 ml-1">/ {plan.durationDays}d</span>
            <p className="text-[11px] text-white/40 mt-0.5">
              ~ {formatMoney(plan.perMonthKes, "KES")} / month
            </p>
          </>
        )}
      </div>
      <button
        onClick={onSelect}
        disabled={current}
        className={`relative mt-4 w-full h-11 rounded-xl font-black text-sm disabled:opacity-60 ${
          highlight ? "text-white" : "text-white bg-white/10 hover:bg-white/15"
        }`}
        style={highlight ? {
          background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%) 50%, hsl(45 100% 55%))",
        } : undefined}
      >
        {current ? "Active" : "Choose plan"}
      </button>
    </motion.div>
  );
};

export default Premium;

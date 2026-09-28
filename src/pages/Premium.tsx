import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Check, X, Ban, Infinity as InfinityIcon,
  MonitorPlay, DownloadCloud, Smartphone, ShieldCheck, Download, Globe,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import CheckoutSheet from "@/components/CheckoutSheet";
import PremiumStatusCard from "@/components/PremiumStatusCard";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";
import { useLocalPrice } from "@/hooks/use-local-price";
import { useCountry } from "@/hooks/use-country";
import { PREMIUM_PLANS, formatMoney, COUNTRIES, currencyForCountry, type PlanId, type PremiumPlan } from "@/lib/pricing";
import DailyQuizBanner from "@/components/DailyQuizBanner";
import CoinRewardsPanel from "@/components/CoinRewardsPanel";
import CoinBalanceButton from "@/components/CoinBalanceButton";

const BENEFITS = [
  { icon: Ban, label: "Ad-free" },
  { icon: MonitorPlay, label: "4K Ultra HD" },
  { icon: DownloadCloud, label: "Offline Play" },
  { icon: InfinityIcon, label: "Unlimited" },
  { icon: Smartphone, label: "Multi-device" },
  { icon: ShieldCheck, label: "Easy Cancel" },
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
    <div className="page-surface min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center px-5 pt-6 pb-4 bg-background/95">
        <button
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="h-10 w-10 flex items-center justify-center rounded-full border border-border active:scale-90 transition-transform"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2.6} />
        </button>
        <span className="ml-4 flex-1 font-black text-lg tracking-tight">Premium</span>
        <CoinBalanceButton />
      </header>

      <div className="pb-32 px-5 sm:px-6 max-w-3xl mx-auto">
        {/* Hero */}
        <section
          className="keep-dark keep-gradient relative overflow-hidden rounded-[2rem] p-6 sm:p-8 mb-8"
          style={{ background: "linear-gradient(135deg, hsl(357 74% 42%), #400000)" }}
        >
          <Download
            aria-hidden
            className="absolute -right-4 -top-4 h-32 w-32 text-white opacity-10"
            strokeWidth={2.6}
          />
          <h1 className="relative z-10 text-2xl sm:text-4xl font-black leading-[1.15] text-white keep-white">
            Download once.<br />Watch anywhere,<br />offline.
          </h1>
          <p className="relative z-10 mt-3 text-sm font-semibold text-white/95 keep-white max-w-md">
            Streaming is free for everyone. Premium unlocks unlimited downloads and full offline playback.
          </p>

          {active && (
            <div className="relative z-10 mt-5 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-black/25">
              <Check className="h-4 w-4 text-white keep-white" strokeWidth={3} />
              <span className="text-sm font-black text-white keep-white">
                You're on Premium ({currentPlan.replace("premium_", "")})
              </span>
            </div>
          )}
        </section>

        <PremiumStatusCard variant="banner" />

        <div className="-mx-5 mb-4 sm:-mx-6">
          <DailyQuizBanner />
        </div>
        <CoinRewardsPanel className="mx-0 mt-4 mb-8" />

        {/* Benefits */}
        <section className="mb-8">
          <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-4">
            What you get
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {BENEFITS.map((b) => (
              <div
                key={b.label}
                className="p-4 rounded-2xl bg-secondary border border-border flex flex-col gap-2"
              >
                <b.icon className="h-5 w-5 text-primary" strokeWidth={2.6} />
                <span className="text-sm font-black">{b.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Plans */}
        <section className="mb-8 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
              Choose your plan
            </h2>
            <CountryPicker />
          </div>
          {PREMIUM_PLANS.map((p) => (
            <PlanCard
              key={p.id}
              plan={p}
              onSelect={() => {
                if (!user) { navigate("/profile?mode=signin"); return; }
                setSelected(p.id);
              }}
              current={active && currentPlan === p.id}
            />
          ))}
          <p className="text-[11px] text-muted-foreground pt-1 text-center">
            Prices shown in your local currency — payment is securely processed in KES at the live exchange rate.
          </p>
        </section>


        {/* Comparison */}
        <section className="mb-6">
          <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-4">
            Free vs Premium
          </h2>
          <div className="rounded-2xl border border-border overflow-hidden">
            <div className="grid grid-cols-[1fr_70px_90px] text-[10px] uppercase tracking-widest text-muted-foreground font-black bg-secondary px-4 py-3 border-b border-border">
              <span>Feature</span>
              <span className="text-center">Free</span>
              <span className="text-center">Premium</span>
            </div>
            {COMPARE_ROWS.map((r) => (
              <div key={r.label} className="grid grid-cols-[1fr_70px_90px] items-center px-4 py-3 border-b border-border last:border-0">
                <span className="text-sm font-bold text-foreground">{r.label}</span>
                <span className="flex justify-center">
                  {r.free ? <Check className="h-4 w-4 text-muted-foreground" /> : <X className="h-4 w-4 text-muted-foreground/50" />}
                </span>
                <span className="flex justify-center">
                  {r.premium ? <Check className="h-4 w-4 text-primary" /> : <X className="h-4 w-4 text-muted-foreground/50" />}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <CheckoutSheet open={!!selected} onClose={() => setSelected(null)} planId={selected} />
      <BottomNav />
    </div>
  );
};

const CountryPicker = () => {
  const { country, setCountry } = useCountry();
  return (
    <label className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
      <Globe className="h-3.5 w-3.5" />
      <select
        aria-label="Billing country"
        value={country}
        onChange={(e) => setCountry(e.target.value)}
        className="bg-secondary border border-border rounded-[3px] px-2 py-1 text-[11px] font-bold text-foreground outline-none max-w-[150px]"
      >
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name} ({currencyForCountry(c.code)})
          </option>
        ))}
      </select>
    </label>
  );
};

const PlanCard = ({ plan, onSelect, current }: {
  plan: PremiumPlan;
  onSelect: () => void;
  current: boolean;
}) => {
  const price = useLocalPrice(plan.priceKes);
  const highlight = plan.bestValue;
  const showLocal = price.isConverted && price.ready;

  const isMonthly = plan.id === "premium_monthly";

  return (
    <div
      className={`relative p-5 rounded-3xl flex items-center justify-between gap-3 ${
        isMonthly
          ? "bg-white text-neutral-900"
          : highlight
            ? "keep-dark keep-white bg-primary"
            : "bg-secondary border border-border"
      }`}
    >
      {highlight && (
        <span className="absolute -top-3 left-6 bg-white text-primary text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
          Best Value
        </span>
      )}
      <div className="min-w-0">
        <p className={`text-[11px] font-black uppercase tracking-widest ${isMonthly ? "text-neutral-500" : highlight ? "text-white/90 keep-white" : "text-muted-foreground"}`}>
          {plan.label}
        </p>
        <p className={`text-lg font-black ${isMonthly ? "text-neutral-900" : highlight ? "text-white keep-white" : "text-foreground"}`}>
          {showLocal ? price.display : formatMoney(plan.priceKes, "KES")}
          {showLocal && (
            <span className={`text-xs font-bold ml-1.5 ${isMonthly ? "text-neutral-500" : highlight ? "text-white/90 keep-white" : "text-muted-foreground"}`}>
              ≈ {price.kesDisplay}
            </span>
          )}
        </p>
        <p className={`text-[11px] font-bold ${isMonthly ? "text-neutral-500" : highlight ? "text-white/90 keep-white" : "text-muted-foreground"}`}>
          {plan.tagline} · {plan.durationDays}d
        </p>



      </div>

      <button
        onClick={onSelect}
        disabled={current}
        className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-black active:scale-95 transition-all disabled:opacity-60 ${
          isMonthly ? "bg-primary text-white" : highlight ? "bg-white text-primary keep-white" : "bg-secondary text-foreground"
        }`}
      >
        {current ? "Active" : "Choose Plan"}
      </button>
    </div>
  );
};

export default Premium;

import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Check, Crown, Sparkles } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";

interface Plan {
  id: string;
  name: string;
  price: string;
  period: string;
  tagline: string;
  highlight?: boolean;
}

const PLANS: Plan[] = [
  {
    id: "weekly",
    name: "Weekly",
    price: "KSh 60",
    period: "/week",
    tagline: "Try it out, cancel anytime.",
  },
  {
    id: "monthly",
    name: "Monthly",
    price: "KSh 180",
    period: "/month",
    tagline: "Most popular — save vs. weekly.",
    highlight: true,
  },
  {
    id: "annual",
    name: "Annual",
    price: "KSh 999",
    period: "/year",
    tagline: "Best value — under KSh 84 / month.",
  },
];

const BENEFITS = [
  "Watch unlimited movies and series",
  "Download everything to your device",
  "Offline viewing, anywhere",
  "No ads, ever",
  "Full 1080p quality",
  "Multi-device sync",
];

const Premium = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-neutral-900 text-white">
      <Navbar />

      <div className="pt-16 pb-32 px-5 max-w-3xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-white/70 hover:text-white mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl px-6 py-8 mb-6 shadow-lg"
          style={{
            background:
              "linear-gradient(135deg, #7a1a1a 0%, #b93838 35%, #d4a24a 75%, #e8c76a 100%)",
          }}
        >
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-transparent" />
          <div className="relative flex items-center gap-4 mb-3">
            <div className="w-12 h-12 rounded-full bg-black/25 flex items-center justify-center">
              <Crown className="h-7 w-7 text-yellow-300" strokeWidth={2} />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-widest text-white/90">
                iBlix Premium
              </p>
              <h1 className="text-2xl font-black text-yellow-100 drop-shadow">
                Unlimited. Ad-free.
              </h1>
            </div>
          </div>
          <p className="relative text-sm text-white/95 max-w-md">
            Watch and download everything on iBlix. One membership, every device.
          </p>
        </motion.div>

        {/* Coming soon ribbon */}
        <div className="mb-6 rounded-2xl border border-yellow-400/30 bg-yellow-400/10 px-4 py-3 flex items-center gap-3">
          <Sparkles className="h-5 w-5 text-yellow-300 flex-shrink-0" />
          <div>
            <p className="text-sm font-extrabold text-yellow-200">Coming soon</p>
            <p className="text-[11px] text-white/70">
              Subscriptions launch once the app is fully completed. Plans and prices below are final.
            </p>
          </div>
        </div>

        {/* Plans */}
        <h2 className="text-lg font-extrabold mb-3">Choose your plan</h2>
        <div className="space-y-3 mb-8">
          {PLANS.map((p) => (
            <div
              key={p.id}
              className={`relative rounded-2xl border px-5 py-4 flex items-center justify-between ${
                p.highlight
                  ? "border-red-500/70 bg-gradient-to-br from-red-600/15 to-yellow-500/10"
                  : "border-white/10 bg-neutral-800/70"
              }`}
            >
              {p.highlight && (
                <span className="absolute -top-2 left-4 text-[10px] font-black uppercase tracking-widest bg-red-600 text-white px-2 py-0.5 rounded-full">
                  Most popular
                </span>
              )}
              <div className="min-w-0">
                <p className="text-base font-black">{p.name}</p>
                <p className="text-[11px] text-white/60 mt-0.5">{p.tagline}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-lg font-black text-yellow-200">{p.price}</p>
                <p className="text-[10px] text-white/50 uppercase tracking-wider">{p.period}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Benefits */}
        <h2 className="text-lg font-extrabold mb-3">Everything you get</h2>
        <div className="rounded-2xl bg-neutral-800/70 px-4 py-3 mb-8">
          {BENEFITS.map((b) => (
            <div key={b} className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0">
              <span className="flex-shrink-0 h-6 w-6 rounded-full bg-emerald-600/20 text-emerald-400 flex items-center justify-center">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              <span className="text-sm text-white/90 font-semibold">{b}</span>
            </div>
          ))}
        </div>

        <button
          disabled
          className="w-full rounded-2xl bg-neutral-700 text-white/60 font-black py-3.5 cursor-not-allowed"
        >
          Coming soon
        </button>
        <p className="text-center text-[11px] text-white/40 mt-3">
          We'll notify you the moment plans go live.
        </p>
      </div>

      <BottomNav />
    </div>
  );
};

export default Premium;

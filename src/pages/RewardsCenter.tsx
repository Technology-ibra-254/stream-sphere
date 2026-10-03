import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Coins, Gift, Trophy } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import CoinRewardsPanel from "@/components/CoinRewardsPanel";
import DailyQuizBanner from "@/components/DailyQuizBanner";
import { useAuth } from "@/contexts/AuthContext";
import { useCoinBalance } from "@/hooks/use-coin-balance";

type RewardsTab = "quiz" | "coins";

const RewardsCenter = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { data: balance, isLoading, isError } = useCoinBalance();
  const [tab, setTab] = useState<RewardsTab>(() => searchParams.get("tab") === "coins" ? "coins" : "quiz");

  return (
    <div className="page-surface min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="flex h-9 w-9 items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-wider text-primary">Daily play · real rewards</p>
            <h1 className="text-base font-black">Rewards Center</h1>
          </div>
          {user && (
            <span className="flex h-9 items-center gap-1.5 border border-amber-400/30 bg-amber-400/10 px-2.5 text-xs font-black tabular-nums text-amber-500" aria-live="polite">
              <Coins className="h-4 w-4" />
              {isError ? "—" : isLoading ? "…" : balance ?? "—"}
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8">
        <div role="tablist" aria-label="Rewards" className="grid grid-cols-2 border-b border-border">
          <button
            type="button"
            role="tab"
            id="rewards-tab-quiz"
            aria-selected={tab === "quiz"}
            aria-controls="rewards-panel-quiz"
            onClick={() => setTab("quiz")}
            className={`flex min-h-12 items-center justify-center gap-2 border-b-2 px-3 text-sm font-black transition-colors ${tab === "quiz" ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            <Trophy className="h-4 w-4" /> Daily Quiz
          </button>
          <button
            type="button"
            role="tab"
            id="rewards-tab-coins"
            aria-selected={tab === "coins"}
            aria-controls="rewards-panel-coins"
            onClick={() => setTab("coins")}
            className={`flex min-h-12 items-center justify-center gap-2 border-b-2 px-3 text-sm font-black transition-colors ${tab === "coins" ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            <Gift className="h-4 w-4" /> Coins &amp; Invites
          </button>
        </div>

        {tab === "quiz" ? (
          <section id="rewards-panel-quiz" role="tabpanel" aria-labelledby="rewards-tab-quiz" className="pt-6">
            <div className="mb-5 max-w-2xl">
              <h2 className="text-xl font-black">Play a little. Earn a little.</h2>
              <p className="mt-1 text-sm text-muted-foreground">Answer one movie question each day. A correct answer adds 10 coins to your balance.</p>
            </div>
            <DailyQuizBanner />
          </section>
        ) : (
          <section id="rewards-panel-coins" role="tabpanel" aria-labelledby="rewards-tab-coins" className="pt-6">
            <div className="mb-5 max-w-2xl">
              <h2 className="flex items-center gap-2 text-xl font-black"><Coins className="h-5 w-5 text-amber-500" /> Coins that unlock more</h2>
              <p className="mt-1 text-sm text-muted-foreground">Redeem 400 coins for 3 days of download access, or invite a friend and earn together.</p>
            </div>
            <CoinRewardsPanel className="mx-0 mt-0" />
          </section>
        )}
      </main>
      <BottomNav />
    </div>
  );
};

export default RewardsCenter;
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Coins, Gift } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import CoinRewardsPanel from "@/components/CoinRewardsPanel";
import { useAuth } from "@/contexts/AuthContext";
import { useCoinBalance } from "@/hooks/use-coin-balance";

const RewardsCenter = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: balance, isLoading, isError } = useCoinBalance();

  return (
    <div className="page-surface min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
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
            <p className="text-[10px] font-black uppercase tracking-wider text-primary">Invite friends · earn rewards</p>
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
        <section className="pt-6">
            <div className="mb-5 max-w-2xl">
              <h2 className="flex items-center gap-2 text-xl font-black"><Coins className="h-5 w-5 text-amber-500" /> Coins that unlock more</h2>
              <p className="mt-1 text-sm text-muted-foreground">Redeem 1,000 coins for 3 days of download access, or invite a friend and earn together.</p>
            </div>
            <CoinRewardsPanel className="mx-0 mt-0" />
        </section>
      </main>
      <BottomNav />
    </div>
  );
};

export default RewardsCenter;
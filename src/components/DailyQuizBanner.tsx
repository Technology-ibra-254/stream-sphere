import { ArrowRight, Coins, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCoinBalance } from "@/hooks/use-coin-balance";

const DailyQuizBanner = () => {
  const { user } = useAuth();
  const { data: balance, isError } = useCoinBalance();

  return (
    <section className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <div className="relative flex flex-col gap-4 overflow-hidden border border-border border-t-2 border-t-primary bg-card px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:px-5">
        <div className="flex h-12 w-12 flex-none items-center justify-center bg-primary text-primary-foreground shadow-sm">
          <Trophy className="h-5 w-5" strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-primary">Daily challenge · 10 coins</p>
          <h2 className="mt-0.5 text-base font-black text-foreground">Daily Movie Quiz</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">One question. A fresh challenge every day.</p>
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          {user && (
            <span className="flex items-center gap-1.5 text-xs font-black text-amber-600 dark:text-amber-400" aria-live="polite">
              <Coins className="h-4 w-4" />
              {isError ? "Balance unavailable" : `${balance ?? "..."} coins`}
            </span>
          )}
          <Link
            to={user ? "/daily-quiz" : "/profile?view=signin"}
            className="flex h-10 items-center gap-2 bg-primary px-4 text-xs font-black text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {user ? "Play today" : "Sign in to play"}<ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default DailyQuizBanner;
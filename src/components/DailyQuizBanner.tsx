import { ArrowRight, Coins, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCoinBalance } from "@/hooks/use-coin-balance";

const DailyQuizBanner = () => {
  const { user } = useAuth();
  const { data: balance, isError } = useCoinBalance();

  return (
    <section className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <div className="flex flex-col gap-4 border border-primary/25 bg-card px-4 py-4 sm:flex-row sm:items-center sm:px-5">
        <div className="flex h-11 w-11 flex-none items-center justify-center bg-primary/10 text-primary">
          <Trophy className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-black text-foreground">Know your movies?</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Answer today’s trivia question and earn virtual coins.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400" aria-live="polite">
            <Coins className="h-4 w-4" />
            {user ? (isError ? "Balance unavailable" : `${balance ?? "..."} coins`) : "Daily reward"}
          </span>
          <Link
            to={user ? "/daily-quiz" : "/profile?view=signin"}
            className="flex h-9 items-center gap-2 bg-primary px-3 text-xs font-black text-primary-foreground hover:bg-primary/90"
          >
            {user ? "Play" : "Sign in"}<ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default DailyQuizBanner;
import { Coins } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCoinBalance } from "@/hooks/use-coin-balance";

const CoinBalanceButton = ({ compact = false }: { compact?: boolean }) => {
  const { user } = useAuth();
  const { data: balance, isError, isLoading } = useCoinBalance();
  if (!user) return null;

  const value = isError ? "—" : isLoading ? "…" : balance ?? "—";

  return (
    <Link
      to="/rewards"
      aria-label={`${value} coins. Open Rewards Center`}
      title="Rewards Center"
      className={`flex flex-shrink-0 items-center justify-center gap-1.5 border border-amber-400/30 bg-amber-400/10 font-black tabular-nums text-amber-500 hover:bg-amber-400/15 ${compact ? "h-8 min-w-[44px] gap-1 px-1.5 text-[11px]" : "h-9 min-w-[54px] px-2 text-xs"}`}
    >
      <Coins className="h-4 w-4" />
      <span>{value}</span>
    </Link>
  );
};

export default CoinBalanceButton;
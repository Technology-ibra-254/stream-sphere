import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Coins } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCoinBalance } from "@/hooks/use-coin-balance";
import { useTheme } from "@/contexts/ThemeContext";

const CoinBalanceButton = ({ compact = false }: { compact?: boolean }) => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { data: balance, isError, isLoading } = useCoinBalance();
  const [gainBurst, setGainBurst] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const prevBalanceRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof balance !== "number" || isLoading || isError) return;

    const prev = prevBalanceRef.current;
    if (prev !== null && balance > prev) {
      const earned = balance - prev;
      setGainBurst(earned);
      setFlash(true);
      const clearFlash = window.setTimeout(() => setFlash(false), 500);
      const clearBurst = window.setTimeout(() => setGainBurst(null), 1200);
      return () => {
        window.clearTimeout(clearFlash);
        window.clearTimeout(clearBurst);
      };
    }

    prevBalanceRef.current = balance;
  }, [balance, isError, isLoading]);

  if (!user) return null;

  const value = isError ? "—" : isLoading ? "…" : balance ?? "—";

  return (
    <div className="relative inline-flex items-center">
      <Link
        to="/rewards"
        aria-label={`${value} coins. Open Rewards Center`}
        title="Rewards Center"
        className={`relative flex flex-shrink-0 items-center justify-center gap-1.5 border bg-transparent font-black tabular-nums transition-all duration-200 ${
          theme === "light"
            ? "border-amber-700/25 text-amber-800 hover:border-amber-800/40 hover:text-amber-900"
            : "border-white/10 text-amber-300/90 hover:border-white/20 hover:text-amber-200"
        } ${compact ? "h-8 min-w-[44px] gap-1 px-1.5 text-[11px]" : "h-9 min-w-[54px] px-2 text-xs"}`}
      >
        <motion.div
          animate={flash ? { scale: [1, 1.15, 1], filter: ["brightness(1)", "brightness(1.35)", "brightness(1)"] } : { scale: 1, filter: "brightness(1)" }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="flex items-center gap-1.5"
        >
          <Coins className="h-4 w-4" />
          <span>{value}</span>
        </motion.div>
      </Link>

      <AnimatePresence>
        {gainBurst !== null && (
          <motion.div
            key={gainBurst}
            initial={{ opacity: 0, y: 6, scale: 0.8 }}
            animate={{ opacity: 1, y: -18, scale: 1 }}
            exit={{ opacity: 0, y: -28, scale: 0.9 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className={`pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-black shadow-[0_0_24px_rgba(251,191,36,0.25)] ${
              theme === "light"
                ? "border border-amber-700/30 bg-amber-100 text-amber-900"
                : "border border-amber-300/30 bg-amber-400/15 text-amber-200"
            }`}
          >
            +{gainBurst}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CoinBalanceButton;
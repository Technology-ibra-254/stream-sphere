import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Coins, Gift, Loader2, Share2, Sparkles, Trophy } from "lucide-react";
import { useCoinAccount } from "@/hooks/use-coin-account";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const CoinRewardsPanel = ({ className = "" }: { className?: string }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: account, isLoading, isError } = useCoinAccount();
  const [copied, setCopied] = useState(false);
  const redeem = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("daily-quiz", {
        body: { action: "redeem", requestId: crypto.randomUUID() },
      });
      if (error) throw error;
      return data as { redeemed: boolean; balance: number; passExpiresAt: string | null };
    },
    onSuccess: async (result) => {
      if (!result.redeemed) {
        toast({ title: "You need 400 coins to redeem this pass" });
        return;
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["coin-account"] }),
        queryClient.invalidateQueries({ queryKey: ["subscription"] }),
        queryClient.invalidateQueries({ queryKey: ["daily-quiz"] }),
      ]);
      toast({ title: "3-day access pass added", description: "Your pass starts after any active Premium or coin-pass time." });
    },
    onError: () => toast({ title: "Could not redeem coins", description: "Please try again in a moment.", variant: "destructive" }),
  });

  const inviteUrl = account?.inviteCode
    ? `https://www.iblix.app/profile?view=signup&ref=${account.inviteCode}`
    : "";

  const shareInvite = async () => {
    if (!inviteUrl) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Join me on iBlix", text: "Sign up for iBlix using my invite link. After your first paid plan, we both get 100 coins.", url: inviteUrl });
      } else {
        await navigator.clipboard.writeText(inviteUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast({ title: "Could not share invite link", description: "Please try again.", variant: "destructive" });
    }
  };

  const balance = account?.balance ?? 0;
  const progress = Math.min(100, Math.round((balance / 400) * 100));
  const activePass = !!account?.passExpiresAt && Date.parse(account.passExpiresAt) > Date.now();

  if (!user) {
    return (
      <section className={`mx-5 mt-5 border border-amber-400/25 border-t-2 border-t-amber-400/80 bg-neutral-900/95 p-4 shadow-sm sm:p-5 ${className}`} aria-labelledby="coin-invite-title">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 flex-none items-center justify-center bg-amber-400/10 text-amber-300">
            <Gift className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">Invite &amp; earn</p>
            <h2 id="coin-invite-title" className="mt-0.5 text-base font-black text-white">Bring a friend. Earn together.</h2>
            <p className="mt-1 text-xs leading-relaxed text-white/55">When a new user joins with your invite and subscribes to their first plan, you both get 100 virtual coins.</p>
          </div>
        </div>
        <Link to="/profile?view=signin" className="mt-4 flex h-10 items-center justify-center bg-primary px-4 text-xs font-black text-primary-foreground hover:bg-primary/90">
          Sign in to get your invite link
        </Link>
      </section>
    );
  }

  return (
    <section className={`mx-5 mt-5 border border-amber-400/25 border-t-2 border-t-amber-400/80 bg-neutral-900/95 p-4 shadow-sm sm:p-5 ${className}`} aria-labelledby="coin-rewards-title">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-none items-center justify-center bg-amber-400/10 text-amber-300">
          <Coins className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <h2 id="coin-rewards-title" className="text-base font-black">iBlix Coins</h2>
            <span className="text-lg font-black text-amber-300" aria-live="polite">
              {isLoading ? "..." : isError ? "—" : balance}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-white/55">Redeem 400 coins for 3 days with downloads unlocked. Streaming is already free. Coins have no cash value.</p>
        </div>
      </div>

      <div className="mt-4" aria-label={`${progress}% toward a 3-day pass`}>
        <div className="mb-1.5 flex justify-between text-[10px] font-bold text-white/45">
          <span>{isError ? "Balance unavailable" : `${balance} / 400 coins`}</span>
          <span>{Math.max(0, 400 - balance)} to redeem</span>
        </div>
        <div className="h-1.5 overflow-hidden bg-white/10">
          <div className="h-full bg-amber-400 transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {activePass && (
        <p className="mt-3 flex items-center gap-2 text-xs font-bold text-emerald-300">
          <Sparkles className="h-4 w-4" /> Pass active until {new Date(account!.passExpiresAt!).toLocaleString()}.
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => redeem.mutate()}
          disabled={balance < 400 || redeem.isPending || isError}
          className="flex h-10 flex-1 items-center justify-center gap-2 bg-primary px-3 text-xs font-black text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {redeem.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gift className="h-4 w-4" />}
          Redeem 400 for 3 days
        </button>
        <Link
          to="/daily-quiz"
          className="flex h-10 items-center justify-center gap-2 border border-amber-400/30 bg-amber-400/10 px-3 text-xs font-bold text-amber-300 hover:bg-amber-400/15"
        >
          <Trophy className="h-4 w-4" /> Play &amp; Earn
        </Link>
        <button
          type="button"
          onClick={() => void shareInvite()}
          disabled={!inviteUrl || isError}
          aria-label={copied ? "Invite link copied" : "Share invite link"}
          title="Share invite link"
          className="flex h-10 items-center justify-center gap-2 border border-white/15 px-3 text-xs font-bold text-white/85 hover:bg-white/5 disabled:opacity-45"
        >
          {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
          {copied ? "Copied" : "Invite"}
        </button>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-white/45">
        Earn 10 coins for a correct daily quiz answer. When a new user you invite subscribes to their first paid plan, you both get 100 coins.
        {account ? ` Successful invites: ${account.rewardedReferrals}.` : ""}
      </p>
    </section>
  );
};

export default CoinRewardsPanel;
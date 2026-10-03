import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
      <section className={`relative mx-5 mt-5 isolate overflow-hidden border border-[#5D4315] bg-[#12100B] text-white ${className}`} aria-labelledby="coin-invite-title">
        <img src="/iblix-coin-invite-card.svg" alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#12100B] via-[#12100B]/95 to-[#12100B]/50" />
        <div className="relative max-w-xl p-5 sm:p-7">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">iBlix rewards club</p>
          <h2 id="coin-invite-title" className="mt-2 text-xl font-black sm:text-2xl">Play. Share. Earn together.</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/75">Answer the daily movie quiz and invite a friend. You can both earn 100 coins when an eligible new member makes their first successful Premium payment.</p>
          <Link to="/profile?view=signin" className="mt-5 inline-flex min-h-11 items-center justify-center bg-[#E1262F] px-5 text-sm font-black text-white hover:bg-[#c91f28]">
            Sign in to start earning <span aria-hidden="true" className="ml-2 text-lg">→</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={`relative mx-5 mt-5 isolate overflow-hidden border border-[#5D4315] bg-[#12100B] text-white ${className}`} aria-labelledby="coin-rewards-title">
      <img src="/iblix-coin-invite-card.svg" alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_top]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#12100B] via-[#12100B]/95 to-[#12100B]/55" />

      <div className="relative p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">Your iBlix rewards</p>
            <h2 id="coin-rewards-title" className="mt-1 text-2xl font-black sm:text-3xl">Coins &amp; invites</h2>
            <p className="mt-1 max-w-lg text-sm leading-relaxed text-white/70">Play the daily quiz, bring a friend, and build your balance toward a download pass.</p>
          </div>
          <div className="min-w-[112px] border-l-2 border-amber-400 pl-3" aria-live="polite">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/55">Coin balance</p>
            <p className="mt-0.5 text-3xl font-black tabular-nums text-amber-300">{isLoading ? "..." : isError ? "—" : balance}</p>
          </div>
        </div>

        <div className="mt-5" role="progressbar" aria-label="Progress toward a 400-coin download pass" aria-valuemin={0} aria-valuemax={400} aria-valuenow={Math.min(balance, 400)}>
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-[11px] font-bold text-white/65">
            <span>{isError ? "Balance unavailable" : `${balance} / 400 coins toward 3 days of downloads`}</span>
            <span>{Math.max(0, 400 - balance)} to go</span>
          </div>
          <div className="h-2 overflow-hidden bg-black/70">
            <div className="h-full bg-amber-400 transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {activePass && (
          <p className="mt-3 border-l-2 border-emerald-400 bg-[#102018] px-3 py-2 text-xs font-bold text-emerald-200">
            Download pass active until {new Date(account!.passExpiresAt!).toLocaleString()}.
          </p>
        )}

        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => redeem.mutate()}
            disabled={balance < 400 || redeem.isPending || isError}
            className="flex min-h-11 items-center justify-center bg-[#E1262F] px-3 text-sm font-black text-white hover:bg-[#c91f28] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {redeem.isPending ? "Adding your pass..." : "Redeem 400 coins"}
          </button>
          <Link to="/daily-quiz" className="flex min-h-11 items-center justify-center border border-amber-400/50 bg-[#241B0C] px-3 text-sm font-bold text-amber-200 hover:bg-[#34250E]">
            Play today&apos;s quiz
          </Link>
          <button
            type="button"
            onClick={() => void shareInvite()}
            disabled={!inviteUrl || isError}
            aria-label={copied ? "Invite link copied" : "Share invite link"}
            className="flex min-h-11 items-center justify-center border border-white/25 bg-[#191919] px-3 text-sm font-bold text-white hover:bg-[#252525] disabled:opacity-45"
          >
            {copied ? "Invite link copied" : "Share invite link"}
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
          <p className="text-xs text-white/55">Successful invites: {isLoading ? "..." : isError ? "—" : account?.rewardedReferrals ?? 0}</p>
          <Link to="/rewards/how-it-works" className="inline-flex min-h-10 items-center border-b border-amber-300 px-1 text-sm font-bold text-amber-200 hover:text-white">
            How rewards work <span aria-hidden="true" className="ml-2 text-lg leading-none">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CoinRewardsPanel;
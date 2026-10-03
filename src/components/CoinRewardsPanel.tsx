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

        <div className="mt-8 border-t border-white/15 pt-6">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">A clear guide to your rewards</p>
          <h3 className="mt-1 text-xl font-black">How coins and invites work</h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/70">There are two ways to earn iBlix Coins: answer a movie question correctly each day, or invite someone new to join iBlix. Your balance is tied to your account, so it stays with you when you sign in on another device.</p>

          <ol className="mt-5 grid gap-3 sm:grid-cols-2">
            <li className="border-l-2 border-amber-400 bg-[#191711] px-4 py-3">
              <p className="text-xs font-black uppercase tracking-wider text-amber-300">01 · Daily movie quiz</p>
              <p className="mt-1 text-sm font-bold text-white">One question, once per day</p>
              <p className="mt-1 text-xs leading-relaxed text-white/65">Open Play today&apos;s quiz and choose your answer. A correct answer earns 10 coins. Each account gets one attempt for that day; an incorrect answer earns no coins. A fresh quiz arrives daily at midnight East Africa Time.</p>
            </li>
            <li className="border-l-2 border-amber-400 bg-[#191711] px-4 py-3">
              <p className="text-xs font-black uppercase tracking-wider text-amber-300">02 · Share your invite</p>
              <p className="mt-1 text-sm font-bold text-white">Send your personal link</p>
              <p className="mt-1 text-xs leading-relaxed text-white/65">Use Share invite link to send your unique iBlix referral link. Your friend needs to create a new account through that link and confirm their email within 7 days of signing up. Signing up alone does not trigger a coin reward.</p>
            </li>
            <li className="border-l-2 border-amber-400 bg-[#191711] px-4 py-3">
              <p className="text-xs font-black uppercase tracking-wider text-amber-300">03 · Earn together</p>
              <p className="mt-1 text-sm font-bold text-white">100 coins for each of you</p>
              <p className="mt-1 text-xs leading-relaxed text-white/65">When an eligible invited member completes their first successful paid Premium subscription, 100 coins are credited to your account and 100 to theirs. This is a one-time reward for each eligible invited account; self-referrals do not qualify.</p>
            </li>
            <li className="border-l-2 border-amber-400 bg-[#191711] px-4 py-3">
              <p className="text-xs font-black uppercase tracking-wider text-amber-300">04 · Redeem your balance</p>
              <p className="mt-1 text-sm font-bold text-white">400 coins unlock 3 days of downloads</p>
              <p className="mt-1 text-xs leading-relaxed text-white/65">Redeeming deducts 400 coins and adds 3 days of download access. If you already have Premium time or a coin pass, the new access starts after that time ends. Streaming is already free on iBlix.</p>
            </li>
          </ol>

          <p className="mt-4 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-white/50">iBlix Coins are virtual rewards: they have no cash value, cannot be transferred, and can only be earned or redeemed through the actions shown here. Referral rewards are credited after the first successful Premium payment is confirmed.</p>
          <p className="mt-2 text-[11px] text-white/45">Successful invites: {isLoading ? "..." : isError ? "—" : account?.rewardedReferrals ?? 0}</p>
        </div>
      </div>
    </section>
  );
};

export default CoinRewardsPanel;
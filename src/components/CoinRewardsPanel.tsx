import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCoinAccount } from "@/hooks/use-coin-account";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { buildEmailInviteUrl, buildInviteUrl } from "@/lib/referral";

type RewardsView = "all" | "coins" | "invites";

const CoinRewardsPanel = ({ className = "", view = "all" }: { className?: string; view?: RewardsView }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: account, isLoading, isError } = useCoinAccount();
  const [copied, setCopied] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const redeem = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("coin-rewards", {
        body: { action: "redeem", requestId: crypto.randomUUID() },
      });
      if (error) throw error;
      return data as { redeemed: boolean; balance: number; passExpiresAt: string | null };
    },
    onSuccess: async (result) => {
      if (!result.redeemed) {
        toast({ title: "You need 1,000 coins to redeem this pass" });
        return;
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["coin-account"] }),
        queryClient.invalidateQueries({ queryKey: ["subscription"] }),
      ]);
      toast({ title: "3-day access pass added", description: "Your pass starts after any active Premium or coin-pass time." });
    },
    onError: () => toast({ title: "Could not redeem coins", description: "Please try again in a moment.", variant: "destructive" }),
  });

  const inviteUrl = user?.id ? buildInviteUrl(user.id) : "";
  const emailInviteUrl = buildEmailInviteUrl(inviteEmail.trim(), inviteUrl);

  const sendEmailInvite = () => {
    if (!emailInviteUrl) {
      toast({ title: "Enter a valid email address", variant: "destructive" });
      return;
    }
    window.location.href = emailInviteUrl;
  };

  const copyInvite = async () => {
    if (!inviteUrl) return;
    try {
      try {
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable.");
        await navigator.clipboard.writeText(inviteUrl);
      } catch {
        const input = document.createElement("textarea");
        input.value = inviteUrl;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.left = "-9999px";
        document.body.appendChild(input);
        input.focus();
        input.select();
        const copied = document.execCommand("copy");
        input.remove();
        if (!copied) throw new Error("Clipboard copy was not permitted.");
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      toast({ title: "Invite link copied" });
    } catch {
      toast({ title: "Could not share invite link", description: "Please try again.", variant: "destructive" });
    }
  };

  const balance = account?.balance ?? 0;
  const progress = Math.min(100, Math.round((balance / 1000) * 100));
  const activePass = !!account?.passExpiresAt && Date.parse(account.passExpiresAt) > Date.now();
  const showCoins = view !== "invites";
  const showInvites = view !== "coins";

  if (!user) {
    return (
      <section className={`me-account-card relative mx-5 mt-5 isolate overflow-hidden border border-[#5D4315] bg-[#12100B] text-white ${className}`} aria-labelledby="coin-invite-title">
        <img src="/iblix-coin-invite-card.svg" alt="" aria-hidden="true" className="me-account-art absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]" />
        <div className="me-account-overlay absolute inset-0 -z-10 bg-gradient-to-r from-[#12100B] via-[#12100B]/95 to-[#12100B]/50" />
        <div className="relative max-w-xl p-5 sm:p-7">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">iBlix rewards club</p>
          <h2 id="coin-invite-title" className="mt-2 text-xl font-black sm:text-2xl">Share. Earn together.</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/75">Invite a friend. You can both earn 100 coins when an eligible new member makes their first successful Premium payment.</p>
          <Link to="/profile?view=signin" className="mt-5 inline-flex min-h-11 items-center justify-center bg-[#E1262F] px-5 text-sm font-black text-white hover:bg-[#c91f28]">
            Sign in to start earning <span aria-hidden="true" className="ml-2 text-lg">→</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={`me-account-card relative mx-5 mt-5 isolate overflow-hidden border border-[#5D4315] bg-[#12100B] text-white ${className}`} aria-labelledby="coin-rewards-title">
      <img src="/iblix-coin-invite-card.svg" alt="" aria-hidden="true" className="me-account-art absolute inset-0 -z-20 h-full w-full object-cover object-[65%_top]" />
      <div className="me-account-overlay absolute inset-0 -z-10 bg-gradient-to-r from-[#12100B] via-[#12100B]/95 to-[#12100B]/55" />

      <div className="relative p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">Your iBlix rewards</p>
            <h2 id="coin-rewards-title" className="mt-1 text-2xl font-black sm:text-3xl">
              {view === "coins" ? "Your coin balance" : view === "invites" ? "Invite friends" : "Coins & invites"}
            </h2>
            <p className="mt-1 max-w-lg text-sm leading-relaxed text-white/70">
              {view === "coins"
                ? "Track your coins and redeem them for download access."
                : view === "invites"
                  ? "Share your personal invite link and earn coins together."
                  : "Invite a friend and build your balance toward a 3-day download pass."}
            </p>
          </div>
          {showCoins && (
            <div className="min-w-[112px] border-l-2 border-amber-400 pl-3" aria-live="polite">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/70">Coin balance</p>
              <p className="mt-0.5 text-3xl font-black tabular-nums text-amber-300">{isLoading ? "..." : isError ? "—" : balance}</p>
            </div>
          )}
        </div>

        {showCoins && (
          <div className="mt-5" role="progressbar" aria-label="Progress toward a 1,000-coin download pass" aria-valuemin={0} aria-valuemax={1000} aria-valuenow={Math.min(balance, 1000)}>
            <div className="mb-2 flex flex-wrap justify-between gap-2 text-[11px] font-bold text-white/75">
              <span>{isError ? "Balance unavailable" : `${balance} / 1,000 coins toward 3 days of downloads`}</span>
              <span>{Math.max(0, 1000 - balance)} to go</span>
            </div>
            <div className="h-2 overflow-hidden bg-black/70">
              <div className="h-full bg-amber-400 transition-[width]" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {showCoins && activePass && (
          <p className="mt-3 border-l-2 border-emerald-400 bg-[#102018] px-3 py-2 text-xs font-bold text-emerald-200">
            Download pass active until {new Date(account!.passExpiresAt!).toLocaleString()}.
          </p>
        )}

        {showCoins && <div className="mt-5 grid gap-2">
          {showCoins && <button
            type="button"
            onClick={() => redeem.mutate()}
            disabled={balance < 1000 || redeem.isPending || isError}
            className="flex min-h-11 items-center justify-center bg-[#E1262F] px-3 text-sm font-black text-white hover:bg-[#c91f28] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {redeem.isPending ? "Adding your pass..." : "Redeem 1,000 coins"}
          </button>}
        </div>}

        {showInvites && (
          <div className={`${showCoins ? "mt-3" : "mt-5"} space-y-2`}>
            <label htmlFor="personal-invite-link" className="block text-xs font-bold text-white/75">
              Invite link
            </label>
            <div className="flex gap-2">
              <input
                id="personal-invite-link"
                type="text"
                readOnly
                value={inviteUrl}
                placeholder={isLoading ? "Loading your invite link…" : isError ? "Invite link unavailable" : "Invite link not available"}
                onFocus={(event) => event.currentTarget.select()}
                className="min-w-0 flex-1 border border-white/25 bg-black/40 px-3 text-xs text-white placeholder:text-white/55"
                aria-describedby="invite-link-status"
              />
              <button
                type="button"
                onClick={() => void copyInvite()}
                disabled={!inviteUrl}
                aria-label={copied ? "Invite link copied" : "Copy invite link"}
                className="min-h-11 shrink-0 border border-white/25 bg-[#191919] px-4 text-sm font-bold text-white hover:bg-[#252525] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
            <div id="invite-link-status" className="flex items-center justify-between gap-3 text-xs text-white/70" aria-live="polite">
              <span>
                {inviteUrl
                  ? "Your invite link is ready. Creating it uses no extra API call."
                  : "Sign in to get your personal invite link."}
              </span>
            </div>
            <label htmlFor="invite-email" className="block pt-2 text-xs font-bold text-white/75">
              Friend&apos;s email
            </label>
            <div className="flex gap-2">
              <input
                id="invite-email"
                type="email"
                autoComplete="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="name@example.com"
                className="min-w-0 flex-1 border border-white/25 bg-black/40 px-3 text-sm text-white placeholder:text-white/55"
              />
              <button
                type="button"
                onClick={sendEmailInvite}
                disabled={!emailInviteUrl}
                className="min-h-11 shrink-0 border border-white/25 bg-[#191919] px-4 text-sm font-bold text-white hover:bg-[#252525] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Invite by email
              </button>
            </div>
            <p className="text-xs text-white/65">
              Opens your email app with the invite ready to send. iBlix does not send or store your friend&apos;s email.
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
          {showInvites && <p className="text-xs text-white/70">Successful invites: {isLoading ? "..." : isError ? "—" : account?.rewardedReferrals ?? 0}</p>}
          <Link to="/rewards/how-it-works" className="inline-flex min-h-10 items-center border-b border-amber-300 px-1 text-sm font-bold text-amber-200 hover:text-white">
            How rewards work <span aria-hidden="true" className="ml-2 text-lg leading-none">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CoinRewardsPanel;
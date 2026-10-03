import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface DailyQuizStatus {
  attempt: unknown | null;
}

const DailyQuizBanner = () => {
  const { user } = useAuth();
  const quizStatus = useQuery({
    queryKey: ["daily-quiz", user?.id],
    enabled: !!user,
    staleTime: 0,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("daily-quiz", {
        body: { action: "get" },
      });
      if (error) throw error;
      return data as DailyQuizStatus;
    },
  });
  const hasPlayedToday = !!quizStatus.data?.attempt;
  const destination = !user
    ? "/profile?view=signin"
    : hasPlayedToday
      ? "/rewards?tab=coins"
      : "/daily-quiz";

  return (
    <section className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <div className="relative isolate min-h-[300px] overflow-hidden border border-white/10 bg-[#111112] text-white shadow-xl sm:min-h-[260px]">
        <img
          src="/iblix-rewards-banner.svg"
          alt="iBlix Coins: play the daily movie quiz and invite friends to earn rewards"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[64%_center]"
          loading="lazy"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#111112] via-[#111112]/95 to-[#111112]/30 sm:via-[#111112]/85 sm:to-transparent" />
        <div className="flex min-h-[300px] flex-col justify-center gap-5 px-5 py-6 sm:min-h-[260px] sm:max-w-[66%] sm:px-8 sm:py-8">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
              iBlix rewards · daily quiz + invites
            </p>
            <h2 className="mt-2 max-w-xl text-2xl font-black leading-tight sm:text-3xl">
              {hasPlayedToday ? "Your next reward could come from a friend." : "Know your movies? Earn 10 iBlix coins."}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/75">
              {hasPlayedToday
                ? "You played today’s quiz. Invite a friend and you can both earn 100 coins when they subscribe."
                : "Answer one movie question today. Get it right for 10 coins, then invite a friend to earn 100 coins together."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={destination}
              className="inline-flex min-h-11 items-center justify-center bg-[#E1262F] px-5 text-sm font-black text-white transition-colors hover:bg-[#c91f28] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {!user ? "Sign in to play & earn" : hasPlayedToday ? "Invite & earn" : "Play & earn coins"}
              <span aria-hidden="true" className="ml-2 text-lg leading-none">→</span>
            </Link>
            <span className="text-[11px] font-semibold text-white/60">
              {!user ? "Your rewards are saved to your iBlix account" : hasPlayedToday ? "Daily quiz complete" : "A new movie question every day"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DailyQuizBanner;
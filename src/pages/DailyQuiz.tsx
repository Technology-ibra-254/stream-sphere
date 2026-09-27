import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Coins, Loader2, LockKeyhole, Trophy, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

interface QuizState {
  quiz: {
    id: string;
    date: string;
    question: string;
    options: string[];
    reward: number;
  };
  balance: number;
  attempt: {
    selectedOption: number;
    isCorrect: boolean;
    coinsAwarded: number;
    alreadyAnswered?: boolean;
    correctOption: number;
    explanation: string;
  } | null;
}

const DailyQuiz = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate("/profile?view=signin", { replace: true });
  }, [authLoading, user, navigate]);

  const quizQuery = useQuery({
    queryKey: ["daily-quiz", user?.id],
    enabled: !!user,
    staleTime: 0,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("daily-quiz", {
        body: { action: "get" },
      });
      if (error) throw error;
      return data as QuizState;
    },
  });

  const submit = useMutation({
    mutationFn: async (option: number) => {
      const quiz = quizQuery.data?.quiz;
      if (!quiz) throw new Error("Today's quiz is unavailable.");
      const { data, error } = await supabase.functions.invoke("daily-quiz", {
        body: {
          action: "submit",
          quizId: quiz.id,
          quizDate: quiz.date,
          selectedOption: option,
        },
      });
      if (error) throw error;
      return data as QuizState;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["daily-quiz", user?.id], data);
      void queryClient.invalidateQueries({ queryKey: ["coin-account", user?.id] });
      setSelectedOption(null);
    },
  });

  if (authLoading || (!user && !authLoading)) {
    return (
      <main className="min-h-screen bg-background text-foreground">
        <header className="flex h-14 items-center border-b border-border/70 px-4">
          <button type="button" onClick={() => navigate(-1)} aria-label="Go back" className="flex h-9 w-9 items-center justify-center text-muted-foreground">
            <ArrowLeft className="h-5 w-5" />
          </button>
        </header>
        <section className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
          <LockKeyhole className="mb-4 h-8 w-8 text-primary" />
          <h1 className="text-xl font-black">Sign in to play</h1>
          <p className="mt-2 text-sm text-muted-foreground">Your daily quiz and coin balance are saved to your iBlix account.</p>
          <Link to="/profile?view=signin" className="mt-6 flex h-10 items-center bg-primary px-5 text-sm font-black text-primary-foreground">
            Sign in
          </Link>
        </section>
      </main>
    );
  }

  const state = quizQuery.data;
  const attempt = state?.attempt;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-3 px-4">
          <button type="button" onClick={() => navigate(-1)} aria-label="Go back" className="flex h-9 w-9 items-center justify-center text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="flex-1 text-base font-black">Daily Movie Quiz</h1>
          <div className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-black">
            <Coins className="h-4 w-4 text-amber-500" />
            {state?.balance ?? "—"}
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-2xl px-4 pb-16 pt-8 sm:pt-12">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center bg-primary/10 text-primary">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-black uppercase text-primary">One question today</p>
            <p className="text-xs text-muted-foreground">A new quiz arrives at midnight East Africa Time.</p>
          </div>
        </div>

        {quizQuery.isLoading ? (
          <div className="flex justify-center py-20"><LoadingSpinner size="lg" variant="primary" /></div>
        ) : quizQuery.error ? (
          <div role="alert" className="border border-destructive/30 bg-destructive/5 p-5">
            <p className="font-bold">Today’s quiz couldn’t load.</p>
            <p className="mt-1 text-sm text-muted-foreground">Please try again in a moment.</p>
            <button type="button" onClick={() => void quizQuery.refetch()} className="mt-4 text-sm font-black text-primary">Try again</button>
          </div>
        ) : state ? (
          <div className="border border-border bg-card p-5 shadow-sm sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-muted-foreground">{state.quiz.date}</span>
              <span className="flex items-center gap-1.5 text-xs font-black text-amber-600 dark:text-amber-400">
                <Coins className="h-4 w-4" /> {state.quiz.reward} coins
              </span>
            </div>
            <h2 className="text-xl font-black leading-snug sm:text-2xl">{state.quiz.question}</h2>

            <div className="mt-6 grid gap-2.5">
              {state.quiz.options.map((option, index) => {
                const chosen = attempt ? attempt.selectedOption === index : selectedOption === index;
                const correctAnswer = !!attempt && attempt.correctOption === index;
                const wrongChoice = !!attempt && chosen && !attempt.isCorrect;
                const style = correctAnswer
                  ? "border-emerald-500/70 bg-emerald-500/10 text-foreground"
                  : wrongChoice
                    ? "border-destructive/70 bg-destructive/10 text-foreground"
                    : chosen
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-background text-foreground hover:border-primary/50";
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={!!attempt || submit.isPending}
                    aria-pressed={chosen}
                    onClick={() => setSelectedOption(index)}
                    className={`flex min-h-12 items-center gap-3 border px-3 py-2.5 text-left text-sm font-semibold transition-colors ${style} disabled:cursor-default`}
                  >
                    <span className="flex h-7 w-7 flex-none items-center justify-center border border-current/20 text-xs font-black">{String.fromCharCode(65 + index)}</span>
                    <span className="flex-1">{option}</span>
                    {correctAnswer && <Check className="h-4 w-4 flex-none text-emerald-500" />}
                    {wrongChoice && <X className="h-4 w-4 flex-none text-destructive" />}
                  </button>
                );
              })}
            </div>

            {attempt ? (
              <div className={`mt-5 border-l-2 py-1 pl-3 ${attempt.isCorrect ? "border-emerald-500" : "border-primary"}`}>
                <p className="text-sm font-black">
                  {attempt.isCorrect ? `Correct! You earned ${attempt.coinsAwarded} coins.` : "Not quite. Better luck on tomorrow’s quiz."}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{attempt.explanation}</p>
              </div>
            ) : (
              <button
                type="button"
                disabled={selectedOption === null || submit.isPending}
                onClick={() => selectedOption !== null && submit.mutate(selectedOption)}
                className="mt-6 flex h-11 w-full items-center justify-center gap-2 bg-primary px-4 text-sm font-black text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Submit answer
              </button>
            )}

            {submit.error && <p role="alert" className="mt-3 text-sm text-destructive">Answer could not be saved. Please try again.</p>}
          </div>
        ) : null}

        <p className="mt-4 text-center text-xs text-muted-foreground">Coins are virtual, have no cash value, and can’t be transferred.</p>
      </section>
    </main>
  );
};

export default DailyQuiz;
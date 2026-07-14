import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Loader2, AlertTriangle, Crown, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";
import { planLabel } from "@/lib/pricing";

type Phase = "checking" | "success" | "failed" | "timeout";

const PaymentSuccess = () => {
  const [params] = useSearchParams();
  const paymentId = params.get("paymentId");
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { refresh } = useSubscription();
  const [phase, setPhase] = useState<Phase>("checking");
  const [planId, setPlanId] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate("/profile?mode=signin"); return; }
    if (!paymentId) { setPhase("failed"); setMessage("Missing payment reference."); return; }

    let cancelled = false;
    let attempt = 0;
    const maxAttempts = 40; // ~2 minutes (3s * 40)

    const tick = async () => {
      if (cancelled) return;
      attempt += 1;
      try {
        const { data, error } = await supabase.functions.invoke("check-payment-status", {
          body: { paymentId },
        });
        if (error) throw error;
        const status = (data as { status?: string; planId?: string })?.status;
        if (status === "success") {
          setPlanId((data as { planId?: string }).planId ?? null);
          setPhase("success");
          refresh();
          setTimeout(() => { if (!cancelled) navigate("/me", { replace: true }); }, 3200);
          return;
        }
        if (status === "failed" || status === "cancelled") {
          setPhase("failed");
          setMessage(status === "cancelled"
            ? "Payment was cancelled before completion."
            : "Payment did not go through. No amount was charged.");
          return;
        }
      } catch (e) {
        // keep polling — transient error
        console.warn("check-payment-status error:", e);
      }
      if (attempt >= maxAttempts) {
        setPhase("timeout");
        return;
      }
      setTimeout(tick, 3000);
    };

    tick();
    return () => { cancelled = true; };
  }, [paymentId, user, authLoading, navigate, refresh]);

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <AnimatePresence mode="wait">
          {phase === "checking" && (
            <motion.div
              key="checking"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="text-center"
            >
              <div className="mx-auto h-20 w-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-5">
                <Loader2 className="h-9 w-9 text-white animate-spin" />
              </div>
              <h1 className="text-2xl font-black mb-2">Confirming your payment…</h1>
              <p className="text-sm text-white/60">
                Hang tight — this can take a few seconds after you approve M-PESA or finish the card checkout.
              </p>
              <div className="mt-6 h-1 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full"
                  style={{ background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%), hsl(45 100% 55%))" }}
                  initial={{ width: "5%" }}
                  animate={{ width: "95%" }}
                  transition={{ duration: 55, ease: "linear" }}
                />
              </div>
            </motion.div>
          )}

          {phase === "success" && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="relative text-center"
            >
              <FlowerBurst />
              <motion.div
                initial={{ scale: 0.4 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
                className="mx-auto h-24 w-24 rounded-full flex items-center justify-center mb-5 relative z-10"
                style={{ background: "linear-gradient(135deg, hsl(0 85% 55%), hsl(20 95% 55%) 55%, hsl(45 100% 55%))" }}
              >
                <CheckCircle2 className="h-12 w-12 text-white" strokeWidth={2.4} />
              </motion.div>
              <h1 className="text-3xl font-black mb-2 relative z-10">Congratulations!</h1>
              <p className="text-sm text-white/70 mb-1 relative z-10">
                Your <span className="font-black text-white">{planLabel(planId ?? "premium")}</span> is now active.
              </p>
              <p className="text-xs text-white/50 mb-6 relative z-10">
                Downloads unlocked · No ads · Full HD quality
              </p>
              <button
                onClick={() => navigate("/me")}
                className="relative z-10 inline-flex items-center gap-2 h-11 px-6 rounded-2xl font-black text-white text-sm"
                style={{ background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%) 50%, hsl(45 100% 55%))" }}
              >
                Go to my dashboard <ArrowRight className="h-4 w-4" />
              </button>
              <p className="text-[11px] text-white/40 mt-3 relative z-10">Redirecting automatically…</p>
            </motion.div>
          )}

          {phase === "failed" && (
            <motion.div key="failed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
              <div className="mx-auto h-20 w-20 rounded-full bg-red-500/10 border border-red-500/40 flex items-center justify-center mb-5">
                <AlertTriangle className="h-9 w-9 text-red-400" />
              </div>
              <h1 className="text-2xl font-black mb-2">Payment failed</h1>
              <p className="text-sm text-white/60 mb-6">{message || "Something went wrong. Please try again."}</p>
              <div className="flex gap-2 justify-center">
                <button
                  onClick={() => navigate("/premium")}
                  className="h-11 px-5 rounded-2xl font-black text-white text-sm bg-white/10 hover:bg-white/15"
                >
                  Try again
                </button>
                <button
                  onClick={() => navigate("/me")}
                  className="h-11 px-5 rounded-2xl font-black text-white text-sm"
                  style={{ background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%) 50%, hsl(45 100% 55%))" }}
                >
                  Back to profile
                </button>
              </div>
            </motion.div>
          )}

          {phase === "timeout" && (
            <motion.div key="timeout" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
              <div className="mx-auto h-20 w-20 rounded-full bg-yellow-500/10 border border-yellow-500/40 flex items-center justify-center mb-5">
                <Crown className="h-9 w-9 text-yellow-300" />
              </div>
              <h1 className="text-2xl font-black mb-2">Still waiting on confirmation</h1>
              <p className="text-sm text-white/60 mb-6">
                Your payment is still being processed. If you approved it, Premium will activate as soon as IntaSend confirms it — usually within a minute.
              </p>
              <div className="flex gap-2 justify-center">
                <button
                  onClick={() => window.location.reload()}
                  className="h-11 px-5 rounded-2xl font-black text-white text-sm bg-white/10 hover:bg-white/15"
                >
                  Check again
                </button>
                <button
                  onClick={() => navigate("/me")}
                  className="h-11 px-5 rounded-2xl font-black text-white text-sm"
                  style={{ background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%) 50%, hsl(45 100% 55%))" }}
                >
                  Go to profile
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

/** Celebratory flower/petal burst using pure framer-motion (no external libs). */
const FlowerBurst = () => {
  const petals = useMemo(() => {
    const items: { emoji: string; x: number; y: number; r: number; d: number }[] = [];
    const set = ["🌸", "🌺", "🌼", "🌷", "💮", "✨"];
    for (let i = 0; i < 22; i++) {
      items.push({
        emoji: set[i % set.length],
        x: (Math.random() - 0.5) * 340,
        y: (Math.random() - 0.5) * 260 - 40,
        r: (Math.random() - 0.5) * 360,
        d: Math.random() * 0.4,
      });
    }
    return items;
  }, []);
  return (
    <div className="pointer-events-none absolute inset-0 z-0">
      {petals.map((p, i) => (
        <motion.span
          key={i}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 0, scale: 0.4 }}
          animate={{ x: p.x, y: p.y, rotate: p.r, opacity: [0, 1, 0.9, 0], scale: 1 }}
          transition={{ duration: 1.8, delay: p.d, ease: "easeOut" }}
          className="absolute left-1/2 top-1/2 text-2xl"
        >
          {p.emoji}
        </motion.span>
      ))}
    </div>
  );
};

export default PaymentSuccess;

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

interface SplashScreenProps {
  onComplete?: () => void;
  ready?: boolean;
  minMs?: number;
  maxWaitMs?: number;
}

/**
 * Splash: giant iBlix wordmark slides slowly from far left into center,
 * then the loading spinner appears and slowly counts up.
 */
export const SplashScreen = ({
  onComplete,
  ready = true,
  minMs = 3600,
  maxWaitMs = 9000,
}: SplashScreenProps) => {
  const [phase, setPhase] = useState<"in" | "exit">("in");
  const [minElapsed, setMinElapsed] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), minMs);
    const hard = setTimeout(() => setPhase("exit"), maxWaitMs);
    return () => { clearTimeout(t); clearTimeout(hard); };
  }, [minMs, maxWaitMs]);

  useEffect(() => {
    // Slow, steady progress that reaches ~95% by the min time so the
    // loading bar feels intentional instead of instant.
    const start = Date.now();
    const iv = setInterval(() => {
      const el = Date.now() - start;
      const pct = Math.min(95, (el / minMs) * 95);
      setProgress(pct);
    }, 80);
    return () => clearInterval(iv);
  }, [minMs]);

  useEffect(() => {
    if (minElapsed && ready) {
      setProgress(100);
      setTimeout(() => setPhase("exit"), 220);
    }
  }, [minElapsed, ready]);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {phase !== "exit" && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black overflow-hidden"
        >
          {/* Ambient red glow behind wordmark */}
          <motion.div
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 0.35, scale: 1.4 }}
            transition={{ duration: 3, ease: "easeOut" }}
            className="absolute w-[560px] h-[560px] rounded-full bg-red-600/25 blur-3xl pointer-events-none"
          />

          {/* Wordmark slides slowly from far left to center */}
          <motion.div
            initial={{ x: "-120vw", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <span
              className="font-black tracking-tighter text-red-600 leading-none drop-shadow-[0_0_60px_rgba(220,38,38,0.7)]"
              style={{ fontSize: "clamp(6rem, 26vw, 14rem)" }}
            >
              iBlix
            </span>
          </motion.div>

          {/* Loading UI comes in after wordmark settles */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.4, duration: 0.5 }}
            className="mt-16 flex flex-col items-center gap-5 w-[240px]"
          >
            <LoadingSpinner size="lg" variant="white" />
            <div className="w-full h-[3px] rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full bg-red-600"
                animate={{ width: `${progress}%` }}
                transition={{ ease: "linear", duration: 0.2 }}
              />
            </div>
            <p className="text-[10px] font-bold tracking-[0.4em] text-white/60 uppercase">
              {progress >= 100 ? "ready" : "loading your cinema"}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

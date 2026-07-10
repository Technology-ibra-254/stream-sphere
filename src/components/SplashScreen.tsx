import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

interface SplashScreenProps {
  onComplete?: () => void;
}

/**
 * Splash: iBlix zooms in from far/deep, bounces into place, then a spinner
 * runs briefly before we hand off to the app. No audio, no typing effect.
 */
export const SplashScreen = ({ onComplete }: SplashScreenProps) => {
  const [phase, setPhase] = useState<"in" | "exit">("in");

  useEffect(() => {
    const t = setTimeout(() => setPhase("exit"), 2400);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {phase !== "exit" && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.55, ease: "easeInOut" }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black overflow-hidden"
        >
          {/* Radial pulse behind the logo — adds depth to the zoom-in */}
          <motion.div
            initial={{ opacity: 0, scale: 0.2 }}
            animate={{ opacity: [0, 0.6, 0.3], scale: [0.2, 1.6, 2] }}
            transition={{ duration: 1.8, ease: "easeOut" }}
            className="absolute w-[420px] h-[420px] rounded-full bg-red-600/25 blur-3xl pointer-events-none"
          />

          {/* iBlix wordmark: starts tiny and far, zooms forward, then bounces */}
          <motion.div
            initial={{ scale: 0.05, opacity: 0, filter: "blur(24px)" }}
            animate={{
              scale: [0.05, 1.25, 0.92, 1.08, 1],
              opacity: [0, 1, 1, 1, 1],
              filter: [
                "blur(24px)",
                "blur(6px)",
                "blur(0px)",
                "blur(0px)",
                "blur(0px)",
              ],
            }}
            transition={{
              duration: 1.4,
              times: [0, 0.55, 0.72, 0.88, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative"
          >
            <span className="font-black tracking-tighter text-red-600 text-7xl sm:text-8xl leading-none drop-shadow-[0_0_40px_rgba(220,38,38,0.6)]">
              iBlix
            </span>
          </motion.div>

          {/* Spinner appears after the logo settles */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.35, duration: 0.35 }}
            className="mt-12"
          >
            <LoadingSpinner size="lg" variant="white" />
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.55, duration: 0.35 }}
            className="mt-6 text-[10px] font-semibold tracking-[0.4em] text-white/50 uppercase"
          >
            powered by iBK
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

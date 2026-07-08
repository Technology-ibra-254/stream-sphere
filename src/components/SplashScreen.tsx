import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

interface SplashScreenProps {
  onComplete?: () => void;
}

const NAME = "iBlix";

/** Play a short mechanical-style tick for each keystroke via Web Audio. */
const playTick = (ctx: AudioContext) => {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  // Slight pitch variation per key feels organic.
  osc.frequency.value = 720 + Math.random() * 260;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.18, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.07);
};

export const SplashScreen = ({ onComplete }: SplashScreenProps) => {
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState<"typing" | "exit">("typing");
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AC();
    } catch { /* audio not available */ }

    let i = 0;
    const iv = setInterval(() => {
      i += 1;
      setTyped(NAME.slice(0, i));
      if (audioCtxRef.current) {
        try { playTick(audioCtxRef.current); } catch { /* ignore */ }
      }
      if (i >= NAME.length) clearInterval(iv);
    }, 180);
    return () => {
      clearInterval(iv);
      try { audioCtxRef.current?.close(); } catch { /* ignore */ }
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setPhase("exit"), 2600);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {phase !== "exit" && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black"
        >
          <div className="flex items-baseline">
            <span className="font-black tracking-tighter text-red-600 text-6xl sm:text-8xl leading-none drop-shadow-[0_0_30px_rgba(220,38,38,0.55)]">
              {typed}
            </span>
            <motion.span
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
              className="ml-1 inline-block w-[6px] h-10 sm:h-14 bg-red-600 rounded-sm"
            />
          </div>

          <div className="mt-12 h-10 w-10 rounded-full border-[3px] border-red-600/25 border-t-red-600 animate-spin" />

          <p className="mt-6 text-xs font-semibold tracking-[0.35em] text-white/50 uppercase">
            powered by iBK
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

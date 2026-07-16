import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Crown, X, LogIn, UserPlus } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
}

/**
 * Shown when a guest presses Download.
 * Never starts a download — only offers Sign In / Create Account.
 */
export const PremiumLockedDialog = ({ open, onClose }: Props) => {
  const navigate = useNavigate();

  const go = (mode: "signin" | "signup") => {
    onClose();
    navigate(`/profile?mode=${mode}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="fixed left-1/2 top-1/2 z-[91] w-[92%] max-w-md -translate-x-1/2 -translate-y-1/2"
          >
            <div className="relative overflow-hidden rounded-3xl bg-neutral-900 border border-white/10 shadow-2xl">
              <div
                className="h-1.5 w-full"
                style={{ background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%), hsl(45 100% 55%))" }}
              />
              <button
                onClick={onClose}
                className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/70"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="p-6 pt-8">
                <div
                  className="mx-auto mb-4 h-14 w-14 rounded-full flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, hsl(0 85% 55%), hsl(20 95% 55%) 55%, hsl(45 100% 55%))" }}
                >
                  <Crown className="h-7 w-7 text-white" strokeWidth={2.2} />
                </div>

                <h2 className="text-center text-xl font-black text-white mb-2">
                  Download Available for Premium Members
                </h2>
                <p className="text-center text-sm text-white/70 leading-relaxed mb-6">
                  Sign in and subscribe to Premium to download movies and watch them offline anywhere.
                </p>

                <div className="space-y-2.5">
                  <button
                    onClick={() => go("signin")}
                    className="w-full h-11 rounded-xl font-bold text-white flex items-center justify-center gap-2"
                    style={{ background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%) 50%, hsl(45 100% 55%))" }}
                  >
                    <LogIn className="h-4 w-4" /> Sign In
                  </button>
                  <button
                    onClick={() => go("signup")}
                    className="w-full h-11 rounded-xl font-bold text-white bg-white/10 hover:bg-white/15 flex items-center justify-center gap-2 border border-white/10"
                  >
                    <UserPlus className="h-4 w-4" /> Create Account
                  </button>
                  <button
                    onClick={onClose}
                    className="w-full h-11 rounded-xl font-semibold text-white/60 hover:text-white/90"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default PremiumLockedDialog;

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
            className="fixed inset-0 z-[90] bg-black/70"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="fixed left-1/2 top-1/2 z-[91] w-[92%] max-w-md -translate-x-1/2 -translate-y-1/2"
          >
            <div className="relative overflow-hidden rounded-[3px] bg-card border border-border shadow-2xl">
              <div
                className="h-1.5 w-full bg-primary"
              />
              <button
                onClick={onClose}
                className="absolute top-3 right-3 h-8 w-8 rounded-full bg-secondary hover:bg-secondary/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="p-6 pt-8">
                <div
                  className="mx-auto mb-4 h-14 w-14 rounded-full flex items-center justify-center bg-primary"
                >
                  <Crown className="h-7 w-7 text-primary-foreground" strokeWidth={2.2} />
                </div>

                <h2 className="text-center text-xl font-black text-foreground mb-2">
                  Download Available for Premium Members
                </h2>
                <p className="text-center text-sm text-muted-foreground leading-relaxed mb-6">
                  Sign in and subscribe to Premium to download movies and watch them offline anywhere.
                </p>

                <div className="space-y-2.5">
                  <button
                    onClick={() => go("signin")}
                    className="w-full h-11 rounded-xl font-bold text-primary-foreground bg-primary hover:bg-primary/90 flex items-center justify-center gap-2 transition-colors"
                  >
                    <LogIn className="h-4 w-4" /> Sign In
                  </button>
                  <button
                    onClick={() => go("signup")}
                    className="w-full h-11 rounded-xl font-bold text-foreground bg-secondary hover:bg-secondary/80 flex items-center justify-center gap-2 border border-border transition-colors"
                  >
                    <UserPlus className="h-4 w-4" /> Create Account
                  </button>
                  <button
                    onClick={onClose}
                    className="w-full h-11 rounded-xl font-semibold text-muted-foreground hover:text-foreground transition-colors"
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

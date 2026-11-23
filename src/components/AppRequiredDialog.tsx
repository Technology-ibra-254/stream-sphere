import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Download, X, Smartphone, WifiOff, Zap } from "lucide-react";
import { downloadApk } from "@/lib/apk";
const logoAsset = { url: "/iblix-app-logo.jpg" };

interface Props {
  open: boolean;
  onClose: () => void;
}

/**
 * Shown when a user tries to download a video from the website.
 * Downloads are only permitted inside the installed Android app, so we
 * offer the APK instead of starting a video download.
 */
export const AppRequiredDialog = ({ open, onClose }: Props) => {
  const navigate = useNavigate();
  const install = () => downloadApk();


  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[90] bg-black/75"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="fixed left-1/2 top-1/2 z-[91] w-[92%] max-w-md max-h-[88vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2"
          >
            <div className="relative overflow-hidden rounded-[3px] bg-card border border-border shadow-2xl">
              <div className="h-1.5 w-full bg-primary" />
              <button
                onClick={onClose}
                aria-label="Close"
                className="absolute top-3 right-3 h-8 w-8 rounded-full bg-secondary hover:bg-secondary/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="p-6 pt-8 text-center">
                <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-secondary ring-1 ring-border overflow-hidden flex items-center justify-center">
                  <img
                    src={logoAsset.url}
                    alt="iBlix"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const el = e.currentTarget;
                      el.style.display = "none";
                      el.insertAdjacentHTML(
                        "afterend",
                        '<span class="text-2xl font-black text-primary">iB</span>',
                      );
                    }}
                  />
                </div>

                <p className="text-[10px] font-black tracking-[0.35em] text-primary uppercase">
                  iBlix Mobile
                </p>
                <h2 className="mt-1.5 text-xl font-black text-foreground">
                  Downloads are app‑only
                </h2>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  To save movies and shows for offline viewing, install the
                  iBlix Android app. Streaming still works right here in the
                  browser.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2 text-foreground">
                  <Perk icon={<Zap className="h-3.5 w-3.5" />} label="Faster" />
                  <Perk icon={<WifiOff className="h-3.5 w-3.5" />} label="Offline" />
                  <Perk icon={<Smartphone className="h-3.5 w-3.5" />} label="Native" />
                </div>

                <div className="mt-6 space-y-2.5">
                  <button
                    onClick={install}
                    className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm flex items-center justify-center gap-2"
                  >
                    <Download className="h-4 w-4" /> Get the App
                  </button>
                  <button
                    onClick={() => { onClose(); navigate("/get-app"); }}
                    className="w-full h-10 rounded-xl border border-border text-foreground hover:bg-secondary text-sm font-bold transition-colors"
                  >
                    See app details
                  </button>
                  <button
                    onClick={onClose}
                    className="w-full h-10 rounded-xl text-muted-foreground hover:text-foreground text-sm font-bold transition-colors"
                  >
                    Keep browsing
                  </button>
                </div>

                <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  iBK Store · Android 7.0+ · Outside Play Store
                </p>

              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const Perk = ({ icon, label }: { icon: React.ReactNode; label: string }) => (
  <div className="rounded-lg bg-secondary border border-border py-1.5 flex items-center justify-center gap-1 text-foreground">
    {icon}
    <span className="text-[11px] font-bold">{label}</span>
  </div>
);

export default AppRequiredDialog;

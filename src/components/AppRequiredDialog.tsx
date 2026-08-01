import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Download, X, Smartphone, WifiOff, Zap } from "lucide-react";
import { downloadApk } from "@/lib/apk";
import logoAsset from "@/assets/iblix-store-logo.jpg.asset.json";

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
            className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="fixed left-1/2 top-1/2 z-[91] w-[92%] max-w-md max-h-[88vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2"
          >
            <div className="relative overflow-hidden rounded-3xl bg-neutral-950 border border-white/10 shadow-2xl">
              <div className="h-1.5 w-full bg-primary" />
              <button
                onClick={onClose}
                aria-label="Close"
                className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/70"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="p-6 pt-8 text-center">
                <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-black ring-1 ring-white/10 overflow-hidden flex items-center justify-center">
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
                <h2 className="mt-1.5 text-xl font-black text-white">
                  Downloads are app‑only
                </h2>
                <p className="mt-2 text-sm text-white/70 leading-relaxed">
                  To save movies and shows for offline viewing, install the
                  iBlix Android app. Streaming still works right here in the
                  browser.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2 text-white/80">
                  <Perk icon={<Zap className="h-3.5 w-3.5" />} label="Faster" />
                  <Perk icon={<WifiOff className="h-3.5 w-3.5" />} label="Offline" />
                  <Perk icon={<Smartphone className="h-3.5 w-3.5" />} label="Native" />
                </div>

                <div className="mt-6 space-y-2.5">
                  <button
                    onClick={install}
                    className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-white font-black text-sm flex items-center justify-center gap-2"
                  >
                    <Download className="h-4 w-4" /> Get the App
                  </button>
                  <button
                    onClick={() => { onClose(); navigate("/get-app"); }}
                    className="w-full h-10 rounded-xl border border-white/15 text-white/80 hover:text-white text-sm font-bold"
                  >
                    See app details
                  </button>
                  <button
                    onClick={onClose}
                    className="w-full h-10 rounded-xl text-white/60 hover:text-white/90 text-sm font-bold"
                  >
                    Keep browsing
                  </button>
                </div>

                <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-white/40">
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
  <div className="rounded-lg bg-white/5 border border-white/10 py-1.5 flex items-center justify-center gap-1">
    {icon}
    <span className="text-[11px] font-bold">{label}</span>
  </div>
);

export default AppRequiredDialog;

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { downloadApk } from "@/lib/apk";
const logoAsset = { url: "/iblix-app-logo.jpg" };

const SHOWN_KEY = "iblix_app_promo_shown_v1";

/**
 * In-session prompt shown once per visit when the user starts playing a video
 * on the website. Suppressed inside the installed app.
 */
const AppPromoDialog = () => {
  const isInstalled = useInstalledApp();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isInstalled) return;
    if (sessionStorage.getItem(SHOWN_KEY)) return;
    const t = setTimeout(() => {
      sessionStorage.setItem(SHOWN_KEY, "1");
      setOpen(true);
    }, 2500);
    return () => clearTimeout(t);
  }, [isInstalled]);

  const download = () => {
    downloadApk();
    setOpen(false);
  };

  if (isInstalled) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="promo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[220] flex items-end sm:items-center justify-center bg-black/80 px-4 pb-6 sm:pb-4"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 26 }}
            className="relative w-full max-w-sm rounded-[3px] bg-card border border-border p-6 shadow-2xl"
          >
            <button
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute top-4 right-4 h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col items-center text-center">
              <img
                src={logoAsset.url}
                alt="iBlix"
                onError={(e) => {
                  const el = e.currentTarget;
                  el.style.display = "none";
                  el.insertAdjacentHTML(
                    "afterend",
                    '<div class="w-16 h-16 rounded-[3px] bg-secondary ring-1 ring-border flex items-center justify-center text-primary font-black text-2xl">iB</div>'
                  );
                }}
                className="w-16 h-16 rounded-[3px] object-cover ring-1 ring-border mb-5"
              />

              <h2 className="text-xl font-black text-foreground leading-tight tracking-tight">
                iBlix is better on the app
              </h2>
              <p className="mt-2 text-sm text-muted-foreground font-medium leading-relaxed max-w-[260px]">
                Smoother playback, offline downloads, and your full watchlist on the go.
              </p>
            </div>

            <div className="mt-5 space-y-2.5">
              <Button
                onClick={download}
                className="w-full h-11 rounded-[3px] bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm"
              >
                Get the App
              </Button>

              <button
                onClick={() => setOpen(false)}
                className="w-full h-10 text-muted-foreground hover:text-foreground text-sm font-bold transition-colors"
              >
                Not Now
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AppPromoDialog;

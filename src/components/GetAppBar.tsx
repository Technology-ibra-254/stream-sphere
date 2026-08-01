import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { Download, ChevronRight, X } from "lucide-react";
import { useInstalledApp } from "@/hooks/use-installed-app";
import logoAsset from "@/assets/iblix-store-logo.jpg.asset.json";

const HIDDEN_ROUTES = ["/get-app"];

/**
 * Persistent site-wide "Get the app" bar. Visible on every page while the
 * user is browsing the website; never rendered inside the installed app.
 */
export const GetAppBar = () => {
  const isInstalled = useInstalledApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [minimized, setMinimized] = useState(false);

  if (isInstalled) return null;
  if (HIDDEN_ROUTES.some((r) => pathname.startsWith(r))) return null;

  return (
    <AnimatePresence initial={false} mode="wait">
      {minimized ? (
        <motion.button
          key="mini"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          onClick={() => setMinimized(false)}
          aria-label="Get the iBlix app"
          className="fixed right-3 bottom-[5.5rem] md:bottom-6 z-[120] h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/40 flex items-center justify-center"
        >
          <Download className="h-5 w-5" />
        </motion.button>
      ) : (
        <motion.div
          key="bar"
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 60, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed inset-x-0 bottom-[4.25rem] md:bottom-0 z-[120] px-3 pb-2 md:px-0 md:pb-0"
        >
          <div className="mx-auto max-w-3xl md:max-w-none flex items-center gap-3 rounded-xl md:rounded-none border border-border md:border-x-0 md:border-b-0 bg-neutral-900/95 backdrop-blur px-3 py-2.5 shadow-2xl">
            <img
              src={logoAsset.url}
              alt="iBlix app icon"
              className="h-10 w-10 rounded-lg object-cover ring-1 ring-white/10 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-foreground leading-tight truncate">
                Get the iBlix app
              </p>
              <p className="text-[11px] font-semibold text-muted-foreground truncate">
                Offline downloads · faster playback
              </p>
            </div>
            <button
              onClick={() => navigate("/get-app")}
              className="shrink-0 h-9 px-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-black inline-flex items-center gap-1"
            >
              Install <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setMinimized(true)}
              aria-label="Minimize"
              className="shrink-0 h-8 w-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GetAppBar;

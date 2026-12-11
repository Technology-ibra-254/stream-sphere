import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { useInstalledApp } from "@/hooks/use-installed-app";
const logoAsset = { url: "/iblix-app-logo.jpg" };

const HIDDEN_ROUTES = ["/get-app", "/profile", "/new-hot", "/films-shows"];

/**
 * Persistent site-wide "Get the app" bar. Visible on every page while the
 * user is browsing the website; never rendered inside the installed app.
 */
export const GetAppBar = () => {
  const isInstalled = useInstalledApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(false);

  if (isInstalled) return null;
  if (hidden) return null;
  if (HIDDEN_ROUTES.some((r) => pathname.startsWith(r))) return null;

  return (
    <AnimatePresence initial={false}>
        <motion.div
          key="bar"
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 60, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed inset-x-0 bottom-[4.25rem] md:bottom-0 z-[120] px-3 pb-2 md:px-0 md:pb-0"
        >
          <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-[3px] border border-border bg-card px-4 py-3 shadow-2xl md:max-w-none md:rounded-none md:border-x-0 md:border-b-0">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-foreground leading-tight truncate">
                Get the iBlix app
              </p>
              <p className="text-[11px] font-semibold text-muted-foreground truncate">
                Download titles and watch anywhere
              </p>
            </div>
            <button
              onClick={() => navigate("/get-app")}
              className="h-9 shrink-0 rounded-[3px] bg-primary px-4 text-xs font-black text-primary-foreground"
            >
              Get App
            </button>
            <button
              onClick={() => setHidden(true)}
              aria-label="Dismiss"
              className="flex h-8 w-8 shrink-0 items-center justify-center text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
    </AnimatePresence>
  );
};

export default GetAppBar;

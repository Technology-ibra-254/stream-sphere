import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import iblixLogo from "@/assets/iblix-logo-full.png";

const PWA_DISMISSED_KEY = "iblix_pwa_dismissed";

const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [visible, setVisible] = useState(false);
  const isInstalledApp = useInstalledApp();

  useEffect(() => {
    if (isInstalledApp) {
      setVisible(false);
      return;
    }

    const dismissed = localStorage.getItem(PWA_DISMISSED_KEY);
    if (dismissed) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setTimeout(() => setVisible(true), 5000);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [isInstalledApp]);

  const install = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem(PWA_DISMISSED_KEY, "true");
  };

  if (isInstalledApp) {
    return null;
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed top-16 left-4 right-4 z-40 mx-auto max-w-md"
        >
          <div className="rounded-[3px] bg-card border border-border p-4 shadow-2xl flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-xl overflow-hidden bg-background flex items-center justify-center">
              <img src={iblixLogo} alt="iBlix" className="w-8 h-8 object-contain" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Add to Home Screen</p>
              <p className="text-xs text-muted-foreground">Use iBlix like a native app</p>
            </div>
            <Button size="sm" onClick={install} className="flex-shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground">
              Install
            </Button>
            <button onClick={dismiss} className="flex-shrink-0 text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PWAInstallPrompt;

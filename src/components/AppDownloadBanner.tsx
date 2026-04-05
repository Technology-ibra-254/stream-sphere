import { useState, useEffect } from "react";
import { X, Download } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import iblixLogo from "@/assets/iblix-logo-full.png";

const APK_URL = "/downloads/iblix-app.apk";
const DISMISSED_KEY = "iblix_banner_dismissed";

const AppDownloadBanner = () => {
  const [visible, setVisible] = useState(false);
  const isInstalledApp = useInstalledApp();

  useEffect(() => {
    if (isInstalledApp) {
      setVisible(false);
      return;
    }

    const dismissed = sessionStorage.getItem(DISMISSED_KEY);
    if (!dismissed) {
      const timer = setTimeout(() => setVisible(true), 3000);
      return () => clearTimeout(timer);
    }
  }, [isInstalledApp]);

  const dismiss = () => {
    setVisible(false);
    sessionStorage.setItem(DISMISSED_KEY, "true");
  };

  if (isInstalledApp) {
    return null;
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed bottom-16 md:bottom-4 left-4 right-4 z-40 mx-auto max-w-md"
        >
          <div className="rounded-2xl bg-card border border-border p-4 shadow-2xl flex items-center gap-3">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl overflow-hidden bg-background flex items-center justify-center">
              <img src={iblixLogo} alt="iBlix" className="w-10 h-10 object-contain" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Get the iBlix App</p>
              <p className="text-xs text-muted-foreground">Better experience on mobile</p>
            </div>
            <a href={APK_URL} download className="flex-shrink-0">
              <Button size="sm" className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground">
                <Download className="h-3.5 w-3.5" /> Install
              </Button>
            </a>
            <button onClick={dismiss} className="flex-shrink-0 text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AppDownloadBanner;

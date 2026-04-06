import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { Download, Smartphone, Globe, X, Zap, Shield, Wifi } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import iblixLogo from "@/assets/iblix-logo-full.png";

const APK_URL = "/downloads/iblix-app.apk";
const INSTALL_DISMISSED_KEY = "iblix_install_dismissed";

interface InstallDialogCtx {
  openInstallDialog: () => void;
}

const InstallDialogContext = createContext<InstallDialogCtx>({ openInstallDialog: () => {} });

export const useInstallDialog = () => useContext(InstallDialogContext);

export const InstallDialogProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [autoShown, setAutoShown] = useState(false);
  const isInstalledApp = useInstalledApp();

  // Capture the PWA beforeinstallprompt event
  useEffect(() => {
    if (isInstalledApp) return;
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [isInstalledApp]);

  // Auto-show after 5s on first visit (website mode only)
  useEffect(() => {
    if (isInstalledApp || autoShown) return;
    const dismissed = sessionStorage.getItem(INSTALL_DISMISSED_KEY);
    if (dismissed) return;
    const timer = setTimeout(() => {
      setOpen(true);
      setAutoShown(true);
    }, 5000);
    return () => clearTimeout(timer);
  }, [isInstalledApp, autoShown]);

  const openInstallDialog = useCallback(() => {
    if (!isInstalledApp) {
      setOpen(true);
    }
  }, [isInstalledApp]);

  const close = () => {
    setOpen(false);
    sessionStorage.setItem(INSTALL_DISMISSED_KEY, "true");
  };

  const installPWA = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") close();
    setDeferredPrompt(null);
  };

  const downloadAPK = () => {
    const a = document.createElement("a");
    a.href = APK_URL;
    a.download = "iblix-app.apk";
    a.click();
  };

  if (isInstalledApp) {
    return (
      <InstallDialogContext.Provider value={{ openInstallDialog }}>
        {children}
      </InstallDialogContext.Provider>
    );
  }

  return (
    <InstallDialogContext.Provider value={{ openInstallDialog }}>
      {children}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
              onClick={close}
            />
            {/* Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 40 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-50 mx-auto max-w-sm"
            >
              <div className="rounded-2xl bg-card border border-border p-6 shadow-2xl relative">
                <button
                  onClick={close}
                  className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>

                {/* Header */}
                <div className="flex flex-col items-center text-center mb-5">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-background flex items-center justify-center mb-3 shadow-lg">
                    <img src={iblixLogo} alt="iBlix" className="w-14 h-14 object-contain" />
                  </div>
                  <h2 className="text-xl font-bold text-foreground">Get iBlix App</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Install for the best streaming experience
                  </p>
                </div>

                {/* Benefits */}
                <div className="space-y-2.5 mb-6">
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Zap className="h-4 w-4 text-primary flex-shrink-0" />
                    <span>Faster loading & smoother playback</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Download className="h-4 w-4 text-primary flex-shrink-0" />
                    <span>Download movies & shows to watch offline</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Shield className="h-4 w-4 text-primary flex-shrink-0" />
                    <span>Ad-free & secure viewing experience</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Wifi className="h-4 w-4 text-primary flex-shrink-0" />
                    <span>No pop-ups or redirects while streaming</span>
                  </div>
                </div>

                {/* Install options */}
                <div className="space-y-3">
                  {deferredPrompt && (
                    <Button
                      onClick={installPWA}
                      className="w-full gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-11"
                    >
                      <Globe className="h-4 w-4" />
                      Install as Web App
                    </Button>
                  )}
                  <Button
                    onClick={downloadAPK}
                    variant={deferredPrompt ? "outline" : "default"}
                    className={`w-full gap-2 font-semibold h-11 ${
                      deferredPrompt
                        ? "border-border bg-secondary/50 hover:bg-secondary text-foreground"
                        : "bg-primary hover:bg-primary/90 text-primary-foreground"
                    }`}
                  >
                    <Smartphone className="h-4 w-4" />
                    Download Android App
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground text-center mt-4">
                  Install the app for downloads & a better experience
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </InstallDialogContext.Provider>
  );
};

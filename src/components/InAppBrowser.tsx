import { useState, useCallback, useEffect, createContext, useContext } from "react";
import { X, ExternalLink, RefreshCw, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { detectInstalledApp } from "@/hooks/use-installed-app";
import { registerInAppBrowser, unregisterInAppBrowser } from "@/lib/open-url";
import splashLogo from "@/assets/iblix-splash-logo.png";

interface InAppBrowserContextType {
  openInApp: (url: string) => void;
}

const InAppBrowserContext = createContext<InAppBrowserContextType>({
  openInApp: () => {},
});

export const useInAppBrowser = () => useContext(InAppBrowserContext);

export const InAppBrowserProvider = ({ children }: { children: React.ReactNode }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const isInstalled = detectInstalledApp();

  const openInApp = useCallback((targetUrl: string) => {
    if (/^(mailto:|tel:|sms:)/i.test(targetUrl)) {
      window.location.href = targetUrl;
      return;
    }
    setLoading(true);
    setUrl(targetUrl);
  }, []);

  useEffect(() => {
    if (isInstalled) {
      registerInAppBrowser(openInApp);
      return () => unregisterInAppBrowser();
    }
  }, [isInstalled, openInApp]);

  const close = useCallback(() => {
    setUrl(null);
    setLoading(true);
  }, []);

  const reload = useCallback(() => {
    if (!url) return;
    setLoading(true);
    const current = url;
    setUrl(null);
    requestAnimationFrame(() => setUrl(current));
  }, [url]);

  const openExternal = useCallback(() => {
    if (url) window.open(url, "_blank");
  }, [url]);

  return (
    <InAppBrowserContext.Provider value={{ openInApp }}>
      {children}
      <AnimatePresence>
        {url && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-0 z-[100] flex flex-col bg-background"
          >
            <div className="flex items-center gap-2 px-3 py-2 bg-card border-b border-border safe-top">
              <button
                onClick={close}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-foreground transition-colors"
                aria-label="Back / Close"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              
              <img src={splashLogo} alt="iBlix" className="h-5 w-auto" />
              
              <div className="flex-1 min-w-0 px-2">
                <p className="text-xs text-muted-foreground truncate">{url}</p>
              </div>
              <button
                onClick={reload}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground transition-colors"
                aria-label="Reload"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                onClick={openExternal}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground transition-colors"
                aria-label="Open in browser"
              >
                <ExternalLink className="h-4 w-4" />
              </button>
              <button
                onClick={close}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loading && (
              <div className="h-0.5 w-full bg-secondary overflow-hidden">
                <motion.div
                  className="h-full bg-primary"
                  initial={{ x: "-100%" }}
                  animate={{ x: "100%" }}
                  transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
                />
              </div>
            )}

            <iframe
              src={url}
              className="flex-1 w-full border-0"
              onLoad={() => setLoading(false)}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
              title="In-app browser"
            />

            {/* Bottom back button */}
            <div className="flex items-center justify-center py-3 bg-card border-t border-border safe-bottom">
              <button
                onClick={close}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-secondary hover:bg-accent text-foreground font-bold text-sm transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to iBlix
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </InAppBrowserContext.Provider>
  );
};

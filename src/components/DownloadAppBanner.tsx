import { useEffect, useState } from "react";
import { X, Download, ShieldCheck, Zap, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { downloadApk } from "@/lib/apk";

const DISMISS_KEY = "iblix_download_app_banner_v1_dismissed";

/**
 * Mobile-first install prompt shown in website mode only.
 * Centered gracefully on the screen with a light, non-blocking backdrop
 * so the homepage remains visible and the user retains full control.
 */
const DownloadAppBanner = () => {
  const isInstalled = useInstalledApp();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isInstalled) return;
    if (sessionStorage.getItem(DISMISS_KEY)) return;
    const t = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(t);
  }, [isInstalled]);

  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setOpen(false);
  };

  if (isInstalled || !open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Get the iBlix App"
      onClick={close}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/30 dark:bg-black/55 backdrop-blur-[2px] transition-opacity animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[340px] sm:max-w-[380px] rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 duration-200"
      >
        {/* Dismiss Button in top corner */}
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Brand pill */}
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-primary" />
          <p className="text-[11px] font-black uppercase tracking-[0.35em] text-primary">
            iBlix App
          </p>
        </div>

        {/* Heading */}
        <h2 className="mt-2.5 text-xl sm:text-2xl font-black tracking-tight text-foreground leading-tight pr-6">
          Unlimited movies & series, in one app.
        </h2>

        {/* Subtitle */}
        <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-muted-foreground font-medium">
          Get the iBlix Android app for smoother playback, offline downloads, and an ad-free experience.
        </p>

        {/* Benefits list */}
        <div className="mt-4 space-y-2 border-y border-border py-3">
          <FeatureItem icon={WifiOff} label="Download & watch offline" />
          <FeatureItem icon={Zap} label="Smoother, faster streaming" />
          <FeatureItem icon={ShieldCheck} label="No ads, pop-ups, or redirects" />
        </div>

        {/* Actions */}
        <div className="mt-5 space-y-2">
          <Button
            onClick={() => {
              downloadApk();
              close();
            }}
            className="w-full h-11 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm tracking-tight shadow-md flex items-center justify-center gap-2"
          >
            <Download className="h-4 w-4" />
            <span>Get the App</span>
          </Button>
          <button
            type="button"
            onClick={close}
            className="w-full h-9 text-xs font-bold tracking-tight text-muted-foreground hover:text-foreground transition-colors"
          >
            Continue in browser
          </button>
        </div>
      </div>
    </div>
  );
};

const FeatureItem = ({ icon: Icon, label }: { icon: typeof Zap; label: string }) => (
  <div className="flex items-center gap-2.5 text-foreground">
    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
      <Icon className="h-3 w-3" />
    </div>
    <span className="text-xs sm:text-[13px] font-semibold">{label}</span>
  </div>
);

export default DownloadAppBanner;

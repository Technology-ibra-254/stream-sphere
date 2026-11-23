import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { downloadApk } from "@/lib/apk";

const DISMISS_KEY = "iblix_download_app_banner_v1_dismissed";

/**
 * Professional Netflix-style app install banner.
 * Rendered directly to document.body via portal so it remains strictly fixed to the viewport
 * and never scrolls with the homepage.
 */
const DownloadAppBanner = () => {
  const isInstalled = useInstalledApp();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isInstalled) return;
    if (sessionStorage.getItem(DISMISS_KEY)) return;
    const t = setTimeout(() => setOpen(true), 500);
    return () => clearTimeout(t);
  }, [isInstalled]);

  // Lock body scroll while the banner is displayed so the homepage stays fixed
  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setOpen(false);
  };

  if (isInstalled || !open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Get the iBlix App"
      onClick={close}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px] transition-opacity animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[350px] sm:max-w-[400px] rounded-[4px] border border-border bg-card p-6 sm:p-7 shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden"
      >
        {/* Subtle Netflix-red top highlight bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />

        {/* Dismiss Button in top corner */}
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Brand header */}
        <div className="flex items-center gap-2 mb-3">
          <p className="text-[11px] font-black uppercase tracking-[0.38em] text-primary">
            iBlix App
          </p>
        </div>

        {/* Heading */}
        <h2 className="text-xl sm:text-[22px] font-black tracking-tight text-foreground leading-tight pr-6">
          Unlimited movies, TV series, & more.
        </h2>

        {/* Subtitle */}
        <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-muted-foreground font-medium">
          Get the iBlix Android app for the best streaming experience built for your device.
        </p>

        {/* Netflix-style feature checkmarks */}
        <div className="mt-4 space-y-2 border-y border-border py-3.5">
          <FeatureLine label="Download and watch offline" />
          <FeatureLine label="Smoother playback, no buffering" />
          <FeatureLine label="100% ad-free, no pop-ups or redirects" />
        </div>

        {/* Actions */}
        <div className="mt-5 space-y-2.5">
          <Button
            onClick={() => {
              downloadApk();
              close();
            }}
            className="w-full h-11 sm:h-12 rounded-[3px] bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm tracking-wide shadow-md flex items-center justify-center gap-2"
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
    </div>,
    document.body,
  );
};

const FeatureLine = ({ label }: { label: string }) => (
  <div className="flex items-center gap-2.5 text-foreground">
    <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
      <Check className="h-2.5 w-2.5 stroke-[3]" />
    </div>
    <span className="text-xs sm:text-[13px] font-semibold text-foreground/90">{label}</span>
  </div>
);

export default DownloadAppBanner;

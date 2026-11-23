import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { downloadApk } from "@/lib/apk";

const DISMISS_KEY = "iblix_download_app_banner_v1_dismissed";

/**
 * Netflix-style install prompt shown in website mode only. Typography-led,
 * no icons — just a clean, professional invitation to install the app.
 */
const DownloadAppBanner = () => {
  const isInstalled = useInstalledApp();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isInstalled) return;
    if (sessionStorage.getItem(DISMISS_KEY)) return;
    const t = setTimeout(() => setOpen(true), 400);
    return () => clearTimeout(t);
  }, [isInstalled]);

  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setOpen(false);
  };

  if (isInstalled || !open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/80 px-0 sm:px-4">
      <div className="relative w-full sm:max-w-md max-h-[92vh] overflow-y-auto border-t sm:border border-border bg-card px-6 pt-8 pb-7 sm:rounded-[3px] shadow-2xl">
        <p className="text-[11px] font-black uppercase tracking-[0.42em] text-primary">
          iBlix
        </p>

        <h2 className="mt-3 text-[26px] leading-[1.1] font-black tracking-tight text-foreground">
          Unlimited movies and series,
          <br />
          in one app.
        </h2>

        <p className="mt-3 text-[15px] leading-relaxed font-medium text-muted-foreground">
          Get the iBlix Android app for faster playback, offline downloads and an
          ad-free experience built for your device.
        </p>

        <div className="mt-6 space-y-1 border-y border-border py-4">
          <Line label="Download and watch offline" />
          <Line label="Smoother, faster streaming" />
          <Line label="No ads, no pop-ups, no redirects" />
        </div>

        <div className="mt-6 space-y-3">
          <Button
            onClick={() => {
              downloadApk();
              close();
            }}
            className="w-full h-12 rounded-[3px] bg-primary hover:bg-primary/90 text-primary-foreground font-black text-[15px] tracking-tight"
          >
            Get the App
          </Button>
          <button
            onClick={close}
            className="w-full h-10 text-[13px] font-bold tracking-tight text-muted-foreground hover:text-foreground transition-colors"
          >
            Continue in browser
          </button>
        </div>
      </div>
    </div>
  );
};

const Line = ({ label }: { label: string }) => (
  <p className="text-[13.5px] font-semibold text-foreground leading-6">{label}</p>
);

export default DownloadAppBanner;

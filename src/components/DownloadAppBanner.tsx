import { useEffect, useState } from "react";
import { Download, X, WifiOff, Zap, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { downloadApk } from "@/lib/apk";
import logoAsset from "@/assets/iblix-store-logo.jpg.asset.json";

const DISMISS_KEY = "iblix_download_app_banner_v1_dismissed";

/**
 * Replaces the old maintenance notice. Invites website visitors to get the
 * iBlix Android app from the iBK Store. Hidden inside the installed app.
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
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm px-3 pb-4 sm:pb-0">
      <div className="relative w-full max-w-sm max-h-[88vh] overflow-y-auto rounded-2xl border border-white/10 bg-neutral-950 p-5 shadow-[0_20px_60px_-10px_rgba(229,9,20,0.45)]">
        <button
          onClick={close}
          className="absolute right-3 top-3 rounded-full p-1.5 text-white/60 hover:text-white hover:bg-white/10"
          aria-label="Dismiss"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <img
            src={logoAsset.url}
            alt="iBlix app icon"
            className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-white/10 bg-black"
          />
          <div className="min-w-0">
            <p className="text-[10px] font-black tracking-[0.3em] text-primary uppercase">
              iBlix Mobile
            </p>
            <h2 className="text-lg font-black text-white leading-tight">
              Download the iBlix App
            </h2>
          </div>
        </div>

        <p className="mt-3 text-sm font-semibold leading-relaxed text-white/70">
          Get offline downloads, faster playback and a smoother experience.
          Install the latest iBlix build from the iBK Store.
        </p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <Perk icon={<Zap className="h-3.5 w-3.5" />} label="Faster" />
          <Perk icon={<WifiOff className="h-3.5 w-3.5" />} label="Offline" />
          <Perk icon={<Sparkles className="h-3.5 w-3.5" />} label="Ad-Free" />
        </div>

        <div className="mt-4 space-y-2">
          <Button
            onClick={() => { downloadApk(); close(); }}
            className="w-full h-11 rounded-md bg-primary hover:bg-primary/90 text-white font-black text-sm gap-2"
          >
            <Download className="h-4 w-4" /> Get the App
          </Button>
          <button
            onClick={close}
            className="w-full h-9 text-xs font-bold text-white/60 hover:text-white"
          >
            Not now, keep browsing
          </button>
        </div>
      </div>
    </div>
  );
};

const Perk = ({ icon, label }: { icon: React.ReactNode; label: string }) => (
  <div className="rounded-lg bg-white/5 border border-white/10 py-1.5 flex items-center justify-center gap-1 text-white/80">
    {icon}
    <span className="text-[11px] font-bold">{label}</span>
  </div>
);

export default DownloadAppBanner;

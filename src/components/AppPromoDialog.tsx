import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, X, Sparkles, Zap, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import apkAsset from "@/assets/iblixV3.1.apk.asset.json";
import logoAsset from "@/assets/iblix-logo.jpg.asset.json";

const SHOWN_KEY = "iblix_app_promo_shown_v1";

/**
 * Lightweight in-session prompt shown once per visit when the user starts
 * playing a video on the website. Suppressed inside the installed app.
 */
const AppPromoDialog = () => {
  const isInstalled = useInstalledApp();
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (isInstalled) return;
    if (sessionStorage.getItem(SHOWN_KEY)) return;
    const t = setTimeout(() => {
      sessionStorage.setItem(SHOWN_KEY, "1");
      setOpen(true);
    }, 2500);
    return () => clearTimeout(t);
  }, [isInstalled]);

  const download = async () => {
    if (downloading) return;
    setDownloading(true);
    setProgress(0);
    try {
      const res = await fetch(apkAsset.url);
      const total = Number(res.headers.get("content-length")) || apkAsset.size || 0;
      const reader = res.body?.getReader();
      const chunks: Uint8Array[] = [];
      let loaded = 0;
      if (reader) {
        while (true) {
          const { done: rd, value } = await reader.read();
          if (rd) break;
          if (value) {
            chunks.push(value);
            loaded += value.length;
            if (total) setProgress(Math.min(99, Math.round((loaded / total) * 100)));
          }
        }
      }
      const blob = new Blob(chunks as BlobPart[], { type: "application/vnd.android.package-archive" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "iBlix-v3.1.apk";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setProgress(100);
      setDone(true);
    } catch {
      const a = document.createElement("a");
      a.href = apkAsset.url;
      a.download = "iBlix-v3.1.apk";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setProgress(100);
      setDone(true);
    } finally {
      setDownloading(false);
    }
  };

  if (isInstalled) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="promo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[220] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm px-4 pb-6 sm:pb-4"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 26 }}
            className="relative w-full max-w-sm rounded-2xl bg-neutral-950 border border-white/10 p-5 shadow-[0_20px_60px_-10px_rgba(229,9,20,0.5)]"
          >
            <button
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/70"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <img
                src={logoAsset.url}
                alt="iBlix"
                onError={(e) => {
                  const el = e.currentTarget;
                  el.style.display = "none";
                  el.insertAdjacentHTML(
                    "afterend",
                    '<div class="w-14 h-14 rounded-xl bg-black ring-1 ring-white/10 flex items-center justify-center text-primary font-black text-xl">iB</div>'
                  );
                }}
                className="w-14 h-14 rounded-xl object-cover ring-1 ring-white/10"
              />
              <div className="flex-1">
                <p className="text-[10px] font-black tracking-[0.3em] text-primary uppercase">iBlix Mobile</p>
                <h2 className="text-lg font-black text-white leading-tight">
                  iBlix is better on the app
                </h2>
              </div>
            </div>

            <p className="mt-3 text-sm text-white/70 leading-relaxed font-semibold">
              Smoother playback, background downloads, and offline movies — enjoy
              the full cinematic experience on your phone.
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <Perk icon={<Zap className="h-3.5 w-3.5" />} label="Faster" />
              <Perk icon={<WifiOff className="h-3.5 w-3.5" />} label="Offline" />
              <Perk icon={<Sparkles className="h-3.5 w-3.5" />} label="Ad-Free" />
            </div>

            <div className="mt-4 space-y-2">
              <Button
                onClick={download}
                disabled={downloading}
                className="w-full h-11 rounded-md bg-primary hover:bg-primary/90 text-white font-black text-sm gap-2 disabled:opacity-100"
              >
                {done ? "Downloaded — Open the APK" : downloading ? `Downloading… ${progress}%` : (
                  <><Download className="h-4 w-4" /> Get the App</>
                )}
              </Button>
              {(downloading || done) && (
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <motion.div className="h-full bg-primary" animate={{ width: `${progress}%` }} transition={{ ease: "linear", duration: 0.2 }} />
                </div>
              )}
              <button
                onClick={() => setOpen(false)}
                className="w-full h-9 text-white/70 hover:text-white text-xs font-bold"
              >
                Not now, keep watching
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Perk = ({ icon, label }: { icon: React.ReactNode; label: string }) => (
  <div className="rounded-lg bg-white/5 border border-white/10 py-1.5 flex items-center justify-center gap-1 text-white/80">
    {icon}
    <span className="text-[11px] font-bold">{label}</span>
  </div>
);

export default AppPromoDialog;

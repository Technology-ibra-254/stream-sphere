import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, ChevronRight, ShieldCheck, Settings, FileCheck2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import apkAsset from "@/assets/iblixV3.1.apk.asset.json";

const DISMISSED_KEY = "iblix_install_banner_dismissed_v1";

interface Props {
  onContinue?: () => void;
}

const InstallAppBanner = ({ onContinue }: Props) => {
  const isInstalled = useInstalledApp();
  const [visible, setVisible] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (isInstalled) return;
    if (sessionStorage.getItem(DISMISSED_KEY)) return;
    setVisible(true);
  }, [isInstalled]);

  const close = () => {
    setVisible(false);
    sessionStorage.setItem(DISMISSED_KEY, "true");
    onContinue?.();
  };

  const download = () => {
    // Trigger APK download
    const a = document.createElement("a");
    a.href = apkAsset.url;
    a.download = "iBlix-v3.1.apk";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setShowGuide(true);
  };

  if (isInstalled) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="install-banner"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[190] flex items-end sm:items-center justify-center bg-black"
        >
          {/* Cinematic background */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(229,9,20,0.35),transparent_60%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(0,0,0,0.9),black_80%)]" />
            <div
              className="absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.4) 1px, transparent 1px)",
                backgroundSize: "40px 40px",
              }}
            />
          </div>

          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 26 }}
            className="relative w-full sm:max-w-md mx-auto px-6 pb-8 pt-10 sm:rounded-3xl sm:border sm:border-white/10 sm:bg-neutral-950/80 sm:backdrop-blur-xl sm:shadow-[0_30px_80px_-20px_rgba(229,9,20,0.35)]"
          >
            <button
              onClick={close}
              aria-label="Close"
              className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/70"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Big B logo */}
            <div className="flex flex-col items-center text-center">
              <motion.div
                initial={{ scale: 0.6, rotate: -6, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.15 }}
                className="relative w-24 h-24 rounded-[26px] flex items-center justify-center shadow-[0_20px_60px_-10px_rgba(229,9,20,0.7)]"
                style={{
                  background:
                    "linear-gradient(160deg, #E50914 0%, #B0060F 55%, #6E0009 100%)",
                }}
              >
                <span
                  className="text-white leading-none select-none"
                  style={{
                    fontSize: "72px",
                    fontWeight: 900,
                    letterSpacing: "-0.06em",
                    fontFamily: "'Helvetica Neue', Arial, sans-serif",
                    textShadow: "0 4px 20px rgba(0,0,0,0.5)",
                  }}
                >
                  B
                </span>
                <div className="absolute inset-0 rounded-[26px] ring-1 ring-white/10 pointer-events-none" />
              </motion.div>

              <p className="mt-5 text-[11px] font-black tracking-[0.4em] text-primary uppercase">
                iBlix
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                Get the full<br />experience
              </h1>
              <p className="mt-3 text-sm font-semibold text-white/70 max-w-xs">
                Install the iBlix Android app for faster streaming, background
                downloads and offline playback.
              </p>
            </div>

            {/* Feature strip */}
            <div className="mt-6 grid grid-cols-3 gap-2">
              {[
                { label: "4K Ready" },
                { label: "Offline" },
                { label: "Ad-Free" },
              ].map((f) => (
                <div
                  key={f.label}
                  className="rounded-xl bg-white/5 border border-white/10 py-2 text-center"
                >
                  <p className="text-[11px] font-bold text-white/80">{f.label}</p>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="mt-7 space-y-3">
              <Button
                onClick={download}
                className="w-full h-12 rounded-md bg-primary hover:bg-primary/90 text-white font-black text-base gap-2"
              >
                <Download className="h-5 w-5" />
                Download Android App
              </Button>
              <button
                onClick={close}
                className="w-full h-11 rounded-md bg-white/10 hover:bg-white/15 text-white/90 font-bold text-sm flex items-center justify-center gap-1"
              >
                Continue on Website
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Install guide */}
            <AnimatePresence initial={false}>
              {showGuide && (
                <motion.div
                  key="guide"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-5 rounded-xl border border-primary/30 bg-primary/5 p-4">
                    <p className="text-xs font-black text-primary tracking-widest uppercase mb-3">
                      How to install
                    </p>
                    <ol className="space-y-2.5">
                      <Step
                        n={1}
                        icon={<FileCheck2 className="h-4 w-4" />}
                        title="Open the APK"
                        desc="Tap the downloaded iBlix-v3.1.apk file in your notifications or Downloads folder."
                      />
                      <Step
                        n={2}
                        icon={<Settings className="h-4 w-4" />}
                        title="Allow unknown apps"
                        desc="Android will ask permission — tap Settings and enable 'Allow from this source' for your browser."
                      />
                      <Step
                        n={3}
                        icon={<ShieldCheck className="h-4 w-4" />}
                        title="Install & launch"
                        desc="Tap Install, then Open. iBlix will appear on your home screen like any other app."
                      />
                    </ol>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="mt-5 text-[10px] font-bold uppercase tracking-widest text-white/40 text-center">
              APK · Android 7.0+ · Outside Play Store
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Step = ({
  n,
  icon,
  title,
  desc,
}: {
  n: number;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) => (
  <li className="flex gap-3">
    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center font-black text-xs">
      {n}
    </div>
    <div className="flex-1">
      <p className="text-sm font-black text-white flex items-center gap-1.5">
        <span className="text-primary">{icon}</span>
        {title}
      </p>
      <p className="text-xs font-semibold text-white/60 mt-0.5 leading-relaxed">
        {desc}
      </p>
    </div>
  </li>
);

export default InstallAppBanner;

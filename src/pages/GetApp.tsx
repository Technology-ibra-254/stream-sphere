import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Download, WifiOff, Zap, ShieldCheck, Smartphone, CheckCircle2,
} from "lucide-react";
import { APK_SIZE_BYTES, downloadApk } from "@/lib/apk";
import { useInstalledApp } from "@/hooks/use-installed-app";
import logoAsset from "@/assets/iblix-store-logo.jpg.asset.json";

const sizeMb = (APK_SIZE_BYTES / (1024 * 1024)).toFixed(1);

/** Full-page "Download the app" screen. */
const GetApp = () => {
  const navigate = useNavigate();
  const isInstalled = useInstalledApp();
  const [started, setStarted] = useState(false);

  const start = () => {
    downloadApk();
    setStarted(true);
  };


  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 flex items-center gap-3 px-4 h-14 bg-background/90 backdrop-blur border-b border-border">
        <button onClick={() => navigate(-1)} aria-label="Back" className="h-9 w-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-base font-black">Download the iBlix App</h1>
      </header>

      <main className="mx-auto max-w-lg px-5 pb-28 pt-8 text-center">
        <motion.img
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          src={logoAsset.url}
          alt="iBlix Android app icon"
          onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
          className="mx-auto h-24 w-24 rounded-2xl object-cover bg-black ring-1 ring-white/10 shadow-2xl shadow-primary/20"
        />

        <p className="mt-5 text-[10px] font-black uppercase tracking-[0.35em] text-primary">iBlix Mobile</p>
        <h2 className="mt-2 text-2xl font-black leading-tight">
          Stream free. Download offline.
        </h2>
        <p className="mt-3 text-sm font-semibold text-muted-foreground leading-relaxed">
          Movie and series downloads are available only in the Android app.
          Install it from the iBK Store to save titles for offline viewing —
          streaming stays free in your browser.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 text-left">
          <Feature icon={<WifiOff className="h-4 w-4" />} title="Offline downloads" desc="Watch with no data" />
          <Feature icon={<Zap className="h-4 w-4" />} title="Faster playback" desc="Native video engine" />
          <Feature icon={<ShieldCheck className="h-4 w-4" />} title="Safe install" desc="Official iBK Store" />
          <Feature icon={<Smartphone className="h-4 w-4" />} title="Android 7+" desc={`${sizeMb} MB app`} />
        </div>

        <button
          onClick={start}
          className="mt-7 w-full py-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-primary/30"
        >
          <Download className="h-4 w-4" /> Get iBlix on the iBK Store
        </button>

        {started && (
          <div className="mt-4 rounded-xl border border-border bg-card p-4 text-left">
            <p className="inline-flex items-center gap-2 text-sm font-black text-foreground">
              <CheckCircle2 className="h-4 w-4 text-primary" /> Store page opened
            </p>
            <ol className="mt-2 space-y-1 text-xs font-semibold text-muted-foreground list-decimal list-inside">
              <li>Tap Download on the iBK Store page.</li>
              <li>Allow "Install unknown apps" if Android asks.</li>
              <li>Tap Install, then open iBlix.</li>
            </ol>
          </div>
        )}

        {isInstalled && (
          <p className="mt-4 text-xs font-bold text-muted-foreground">
            You're already using the iBlix app.
          </p>
        )}

        <p className="mt-6 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">
          iBK Store · Android 7.0+ · Outside Play Store
        </p>

      </main>
    </div>
  );
};

const Feature = ({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) => (
  <div className="rounded-xl border border-border bg-card p-3">
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">{icon}</span>
    <p className="mt-2 text-xs font-black text-foreground">{title}</p>
    <p className="text-[11px] font-semibold text-muted-foreground">{desc}</p>
  </div>
);

export default GetApp;

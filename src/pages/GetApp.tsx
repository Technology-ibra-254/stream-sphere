import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { APK_SIZE_BYTES, downloadApk } from "@/lib/apk";
import { useInstalledApp } from "@/hooks/use-installed-app";
const logoAsset = { url: "/iblix-app-logo.jpg" };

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
    <div className="page-surface min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 flex items-center gap-3 px-4 h-14 bg-background/90 border-b border-border">
        <button onClick={() => navigate(-1)} aria-label="Back" className="h-9 w-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-base font-black">Download the iBlix App</h1>
      </header>

      <main className="mx-auto max-w-lg px-5 pb-28 pt-8 text-center">
        <img
          src={logoAsset.url}
          alt="iBlix Android app icon"
          onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
          className="mx-auto h-24 w-24 rounded-[3px] bg-black object-cover ring-1 ring-white/10"
        />

        <p className="mt-5 text-xs font-black uppercase text-primary">iBlix for Android</p>
        <h2 className="mt-2 text-3xl font-black leading-tight">
          Your entertainment, ready to go.
        </h2>
        <p className="mt-3 text-sm font-semibold text-muted-foreground leading-relaxed">
          Movie and series downloads are available only in the Android app.
          Install it from the iBK Store to save titles for offline viewing —
          streaming stays free in your browser.
        </p>

        <div className="mt-8 divide-y divide-border border-y border-border text-left">
          <Feature title="Download and watch offline" desc="Save films and episodes for journeys and low-data moments." />
          <Feature title="Built for Android" desc="Smooth full-screen playback on phones, tablets and TV." />
          <Feature title="Official iBlix release" desc={`Securely available from the iBK Store · ${sizeMb} MB.`} />
        </div>

        <button
          onClick={start}
          className="mt-8 w-full rounded-[3px] bg-primary py-4 text-sm font-black text-primary-foreground"
        >
          Get iBlix on the iBK Store
        </button>

        {started && (
          <div className="mt-4 border border-border bg-card p-4 text-left">
            <p className="text-sm font-black text-foreground">Store page opened</p>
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

const Feature = ({ title, desc }: { title: string; desc: string }) => (
  <div className="py-4">
    <p className="text-sm font-black text-foreground">{title}</p>
    <p className="mt-1 text-xs font-semibold leading-relaxed text-muted-foreground">{desc}</p>
  </div>
);

export default GetApp;

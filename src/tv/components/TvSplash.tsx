import { useEffect, useState } from "react";

/**
 * Android TV launch screen. Android shows the static window background while
 * the WebView boots; this takes over the moment React mounts so the handover
 * is seamless instead of flashing a white/black gap.
 */
export default function TvSplash({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const a = window.setTimeout(() => setLeaving(true), 1500);
    const b = window.setTimeout(onDone, 2200);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [onDone]);

  return (
    <div className={`tv-splash ${leaving ? "leaving" : ""}`}>
      <div className="tv-splash-glow" />
      <div className="tv-splash-mark">
        <div className="tv-splash-name">iBlix</div>
        <div className="tv-splash-sub">movie streams</div>
      </div>
      <div className="tv-splash-bar">
        <span />
      </div>
    </div>
  );
}

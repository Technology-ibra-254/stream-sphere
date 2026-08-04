import { useCallback, useEffect, useRef, useState } from "react";
import { createLinkCode, pollLinkCode, signInWithLinkToken } from "@/services/tv-link";
import { useAuth } from "@/contexts/AuthContext";
import { TvFocusable } from "../components/Focusable";
import { CheckCircle2, Loader2, RefreshCw, Smartphone } from "lucide-react";

/**
 * TV account synchronisation (device-code pairing).
 * The TV shows a short code; the signed-in phone approves it at
 * iblix.app/link and the TV is signed into the very same account —
 * watch history, Continue Watching, My List, profile, preferences,
 * subscription and download metadata all sync straight away.
 */
export default function TvSync({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [linked, setLinked] = useState(false);
  const timer = useRef<number | null>(null);

  const start = useCallback(async () => {
    setError(null);
    setCode(null);
    try {
      const res = await createLinkCode();
      setCode(res.code);
    } catch {
      setError("Could not reach iBlix. Check this TV's internet connection.");
    }
  }, []);

  useEffect(() => {
    if (!user) start();
  }, [user, start]);

  useEffect(() => {
    if (!code || linked) return;
    timer.current = window.setInterval(async () => {
      try {
        const res = await pollLinkCode(code);
        if (res.status === "linked" && res.tokenHash) {
          await signInWithLinkToken(res.tokenHash);
          setLinked(true);
          window.setTimeout(onDone, 1600);
        } else if (res.status === "expired") {
          start();
        }
      } catch {
        /* keep polling — transient network blips are normal on TVs */
      }
    }, 3000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [code, linked, onDone, start]);

  if (user && !linked) {
    return (
      <div style={{ padding: "112px 64px" }}>
        <h1 style={{ fontSize: 44, fontWeight: 900, marginBottom: 16 }}>TV Synced</h1>
        <div className="tv-panel">
          <div className="tv-panel-title">
            <CheckCircle2 size={22} style={{ verticalAlign: "-4px", marginRight: 8 }} /> Connected
            as {user.email}
          </div>
          <p className="tv-panel-text">
            Watch history, Continue Watching, My List, favourites, playback progress, profile,
            preferences and download records all stay in sync with your phone.
          </p>
        </div>
        <TvFocusable autoFocus className="tv-btn tv-btn-primary" onClick={onDone}>
          Done
        </TvFocusable>
      </div>
    );
  }

  return (
    <div style={{ padding: "112px 64px" }}>
      <h1 style={{ fontSize: 44, fontWeight: 900, marginBottom: 10 }}>Sync your account</h1>
      <p className="tv-panel-text" style={{ maxWidth: 760, marginBottom: 28 }}>
        Keep your watch history, Continue Watching, My List, downloads and Premium status in sync
        across your phone and this TV.
      </p>

      <div className="tv-sync-grid">
        <div className="tv-panel tv-sync-steps">
          <div className="tv-panel-title">
            <Smartphone size={20} style={{ verticalAlign: "-3px", marginRight: 8 }} /> On your
            phone
          </div>
          <ol className="tv-sync-list">
            <li>Open the iBlix app or website and sign in.</li>
            <li>
              Go to <b>Me → Link a TV</b> (or open <b>iblix.app/link</b>).
            </li>
            <li>Enter the code shown here and confirm.</li>
          </ol>
        </div>

        <div className="tv-panel tv-sync-code-panel">
          <div className="tv-panel-title">Your pairing code</div>
          {linked ? (
            <div className="tv-sync-code" style={{ color: "#4ade80" }}>SYNCED</div>
          ) : code ? (
            <div className="tv-sync-code">{code}</div>
          ) : (
            <div style={{ padding: 24 }}>
              <Loader2 className="animate-spin" size={38} />
            </div>
          )}
          <div className="tv-panel-text">
            {linked
              ? "Signing you in…"
              : error || "Waiting for approval from your phone… this code expires in 10 minutes."}
          </div>
          <TvFocusable
            autoFocus
            className="tv-btn tv-btn-secondary"
            style={{ marginTop: 16 }}
            onClick={start}
          >
            <RefreshCw size={18} /> New code
          </TvFocusable>
        </div>
      </div>
    </div>
  );
}

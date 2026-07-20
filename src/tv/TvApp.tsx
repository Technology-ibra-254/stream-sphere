import { useCallback, useEffect, useState } from "react";
import { PlexHDSearchItem } from "@/services/plexhd";
import { Home, Search as SearchIcon, User } from "lucide-react";
import { TvFocusable } from "./components/Focusable";
import TvHome from "./pages/TvHome";
import TvDetail from "./pages/TvDetail";
import TvPlayer from "./pages/TvPlayer";
import TvSearch from "./pages/TvSearch";
import "./tv.css";

type Screen =
  | { name: "home" }
  | { name: "search" }
  | { name: "me" }
  | { name: "detail"; item: PlexHDSearchItem }
  | { name: "player"; item: PlexHDSearchItem };

const RAIL = [
  { key: "home", label: "Home", Icon: Home },
  { key: "search", label: "Search", Icon: SearchIcon },
  { key: "me", label: "My Account", Icon: User },
] as const;

/**
 * TV shell — self-contained, mounted only when the app detects an Android TV
 * / Google TV device. It reuses existing PlexHD hooks/services so no business
 * logic is duplicated; phone UI is completely untouched.
 */
export default function TvApp() {
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [history, setHistory] = useState<Screen[]>([]);

  const goto = useCallback((next: Screen) => {
    setScreen((prev) => {
      setHistory((h) => [...h, prev]);
      return next;
    });
  }, []);

  const back = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      setScreen(prev);
      return h.slice(0, -1);
    });
  }, []);

  // BACK button — Android TV surfaces it as a browser back-navigation or as
  // the standard "Escape" / "GoBack" key inside the WebView.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen.name === "player") return; // player owns Back
      if (e.key === "Backspace" || e.key === "Escape" || e.key === "GoBack") {
        if (history.length > 0) {
          e.preventDefault();
          back();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, history, back]);

  const openDetail = (item: PlexHDSearchItem) => goto({ name: "detail", item });
  const openPlayer = (item: PlexHDSearchItem) => goto({ name: "player", item });

  // Player is fullscreen — no rail.
  if (screen.name === "player") {
    return (
      <div className="tv-root">
        <TvPlayer item={screen.item} onExit={back} />
      </div>
    );
  }

  return (
    <div className="tv-root">
      <nav className="tv-side-rail" aria-label="Main">
        <div
          style={{
            fontSize: 32,
            fontWeight: 900,
            color: "#e50914",
            marginBottom: 40,
            letterSpacing: "-0.02em",
          }}
        >
          iBlix
        </div>
        {RAIL.map((r) => {
          const active =
            screen.name === r.key ||
            (r.key === "home" && (screen.name === "detail" || screen.name === "home"));
          return (
            <TvFocusable
              key={r.key}
              className={`tv-side-rail-item ${active ? "active" : ""}`}
              onClick={() => {
                setHistory([]);
                setScreen({ name: r.key } as Screen);
              }}
            >
              <r.Icon size={22} style={{ marginRight: 12, verticalAlign: "middle" }} />
              {r.label}
            </TvFocusable>
          );
        })}
      </nav>

      <main className="tv-main">
        {screen.name === "home" && <TvHome onOpen={openDetail} />}
        {screen.name === "search" && <TvSearch onOpen={openDetail} />}
        {screen.name === "detail" && (
          <TvDetail item={screen.item} onBack={back} onPlay={openPlayer} />
        )}
        {screen.name === "me" && (
          <div style={{ padding: "96px 64px", color: "#fff" }}>
            <h1 style={{ fontSize: 48, fontWeight: 900, marginBottom: 16 }}>My Account</h1>
            <p style={{ fontSize: 20, color: "#a0a0a0", maxWidth: 640 }}>
              Sign in from a phone or tablet to manage your subscription, downloads, and profile.
              Your account will automatically sync when you return here.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

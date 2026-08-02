import { useCallback, useEffect, useState } from "react";
import { PlexHDSearchItem } from "@/services/plexhd";
import {
  Home,
  Search as SearchIcon,
  User,
  Film,
  Tv as TvIcon,
  TrendingUp,
  Bookmark,
  Settings as SettingsIcon,
} from "lucide-react";
import { TvFocusable } from "./components/Focusable";
import TvHome from "./pages/TvHome";
import TvDetail from "./pages/TvDetail";
import TvPlayer from "./pages/TvPlayer";
import TvSearch from "./pages/TvSearch";
import TvCatalog, { CatalogKind } from "./pages/TvCatalog";
import TvMe from "./pages/TvMe";
import "./tv.css";

type Screen =
  | { name: "home" }
  | { name: "search" }
  | { name: "me" }
  | { name: "settings" }
  | { name: "catalog"; kind: CatalogKind }
  | { name: "detail"; item: PlexHDSearchItem }
  | { name: "player"; item: PlexHDSearchItem; season?: number; episode?: number };

const RAIL = [
  { key: "home", label: "Home", Icon: Home },
  { key: "movies", label: "Movies", Icon: Film },
  { key: "series", label: "Series", Icon: TvIcon },
  { key: "trending", label: "Trending", Icon: TrendingUp },
  { key: "mylist", label: "My List", Icon: Bookmark },
  { key: "settings", label: "Settings", Icon: SettingsIcon },
] as const;

const TOP_NAV = [
  { key: "home", label: "Home" },
  { key: "movies", label: "Movies" },
  { key: "series", label: "Series" },
  { key: "trending", label: "Trending" },
  { key: "popular", label: "Popular" },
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
  const openPlayer = (item: PlexHDSearchItem, season?: number, episode?: number) =>
    goto({ name: "player", item, season, episode });

  const navTo = (key: string) => {
    setHistory([]);
    if (key === "home") setScreen({ name: "home" });
    else if (key === "settings") setScreen({ name: "settings" });
    else if (key === "me") setScreen({ name: "me" });
    else if (key === "search") setScreen({ name: "search" });
    else setScreen({ name: "catalog", kind: key as CatalogKind });
  };

  const activeKey =
    screen.name === "catalog"
      ? screen.kind
      : screen.name === "detail"
        ? "home"
        : screen.name;

  // Player is fullscreen — no rail.
  if (screen.name === "player") {
    return (
      <div className="tv-root">
        <TvPlayer
          item={screen.item}
          season={screen.season}
          episode={screen.episode}
          onExit={back}
        />
      </div>
    );
  }

  return (
    <div className="tv-root">
      <nav className="tv-side-rail" aria-label="Main">
        <div className="tv-brand">
          <div className="tv-brand-name">iBlix</div>
          <div className="tv-brand-sub">movie streams</div>
        </div>

        <TvFocusable
          className={`tv-side-rail-item ${activeKey === "search" ? "active" : ""}`}
          onClick={() => navTo("search")}
          aria-label="Search"
        >
          <SearchIcon size={22} />
        </TvFocusable>

        {RAIL.map((r) => (
          <TvFocusable
            key={r.key}
            className={`tv-side-rail-item ${activeKey === r.key ? "active" : ""}`}
            onClick={() => navTo(r.key)}
          >
            <r.Icon size={22} />
            {r.label}
          </TvFocusable>
        ))}

        <div className="tv-rail-spacer" />

        <TvFocusable
          className={`tv-side-rail-item ${activeKey === "me" ? "active" : ""}`}
          onClick={() => navTo("me")}
        >
          <span
            style={{
              height: 34, width: 34, borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.35)",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <User size={18} />
          </span>
          Me
        </TvFocusable>
      </nav>

      <div className="tv-topbar">
        {TOP_NAV.map((t) => (
          <TvFocusable
            key={t.key}
            className={`tv-topnav-item ${activeKey === t.key ? "active" : ""}`}
            onClick={() => navTo(t.key)}
          >
            {t.label}
          </TvFocusable>
        ))}
        <div className="tv-topbar-right">
          <TvFocusable className="tv-icon-btn plain" onClick={() => navTo("search")} aria-label="Search">
            <SearchIcon size={26} />
          </TvFocusable>
          <TvFocusable className="tv-icon-btn" onClick={() => navTo("me")} aria-label="My account">
            <User size={24} />
          </TvFocusable>
        </div>
      </div>

      <main className="tv-main">
        {screen.name === "home" && <TvHome onOpen={openDetail} onPlay={openPlayer} />}
        {screen.name === "catalog" && <TvCatalog kind={screen.kind} onOpen={openDetail} />}
        {screen.name === "search" && <TvSearch onOpen={openDetail} />}
        {screen.name === "detail" && (
          <TvDetail item={screen.item} onBack={back} onPlay={openPlayer} />
        )}
        {screen.name === "me" && <TvMe />}
        {screen.name === "settings" && (
          <div style={{ padding: "112px 64px", color: "#fff" }}>
            <h1 style={{ fontSize: 44, fontWeight: 900, marginBottom: 16 }}>Settings</h1>
            <p className="tv-panel-text" style={{ maxWidth: 640 }}>
              Playback and account settings are managed from the iBlix phone app and sync
              automatically to this TV.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

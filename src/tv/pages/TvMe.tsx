import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";
import { useProfile } from "@/hooks/use-profile";
import { useDownloads, formatBytes } from "@/hooks/use-downloads";
import { useContinueWatching, useWatchlist, type WatchProgress } from "@/hooks/use-watchlist";
import type { PlexHDSearchItem } from "@/services/plexhd";
import { Crown, Download, User, Tv } from "lucide-react";
import { TvFocusable } from "../components/Focusable";
import TvGallery, { type TvGalleryEntry } from "../components/TvGallery";

const toPlexItem = (i: WatchProgress): PlexHDSearchItem =>
  ({
    subjectId: String(i.id),
    type: i.type === "tv" ? 2 : 1,
    title: i.title,
    imageUrl: i.poster_path || undefined,
    detailPath: i.plexDetailPath || "",
  }) as PlexHDSearchItem;

const toEntry = (
  i: WatchProgress,
  onPlay: ((item: PlexHDSearchItem, season?: number, episode?: number) => void) | undefined,
  showProgress: boolean,
): TvGalleryEntry => {
  const pct = i.progress && i.duration ? Math.min(100, (i.progress / i.duration) * 100) : 0;
  return {
    key: `${i.type}-${i.plexDetailPath || i.id}-${i.season || 0}-${i.episode || 0}`,
    title: i.title,
    poster: i.poster_path,
    backdrop: i.backdrop_path,
    meta: [
      i.type === "tv" ? "Series" : "Film",
      i.type === "tv" && i.season ? `S${i.season}:E${i.episode || 1}` : null,
      showProgress && pct > 0 ? `${Math.round(pct)}% watched` : null,
    ].filter(Boolean) as string[],
    description: i.episodeName || undefined,
    progressPct: showProgress ? pct : 0,
    onPlay: () => onPlay?.(toPlexItem(i), i.season, i.episode),
  };
};

/** TV account screen — mirrors the phone "Me" page: identity, subscription,
 *  download progress and watch history, all synced from the same backend. */
export default function TvMe({
  onSync,
  onPlay,
}: {
  onSync?: () => void;
  onPlay?: (item: PlexHDSearchItem, season?: number, episode?: number) => void;
} = {}) {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { role, plan, active, expiry, daysRemaining, loading } = useSubscription();
  const downloads = useDownloads();
  const { items: continueItems } = useContinueWatching();
  const { items: watchlist } = useWatchlist();
  const resumable = continueItems.filter((i) => !!i.plexDetailPath);


  return (
    <div style={{ padding: "112px 64px 96px" }}>
      <h1 style={{ fontSize: 44, fontWeight: 900, marginBottom: 24 }}>My iBlix</h1>

      <div className="tv-panel">
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span
            style={{
              height: 64, width: 64, borderRadius: 999,
              background: "rgba(255,255,255,0.1)",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" style={{ height: "100%", width: "100%", objectFit: "cover" }} />
            ) : (
              <User size={30} />
            )}
          </span>
          <div>
            <div className="tv-panel-title" style={{ marginBottom: 4 }}>
              {profile?.display_name || user?.email || "Guest"}
            </div>
            <div className="tv-panel-text">
              {user ? user.email : "Sign in on your phone — this TV syncs automatically."}
            </div>
          </div>
        </div>
      </div>

      <div className="tv-panel">
        <div className="tv-panel-title">
          <Crown size={20} style={{ verticalAlign: "-3px", marginRight: 8, color: "#750a12" }} />
          Subscription
        </div>
        {loading ? (
          <div className="tv-panel-text">Checking your plan…</div>
        ) : (
          <>
            <span className={active ? "tv-pill tv-pill-premium" : "tv-pill tv-pill-free"}>
              {active ? `Premium · ${plan}` : role === "guest" ? "Signed out" : "Free"}
            </span>
            <div className="tv-panel-text" style={{ marginTop: 12 }}>
              {active
                ? `${daysRemaining} day${daysRemaining === 1 ? "" : "s"} remaining${
                    expiry ? ` · renews ${new Date(expiry).toLocaleDateString()}` : ""
                  }`
                : role === "guest"
                  ? "Sign in or link your account from the iBlix app to continue."
                  : "Trailer previews are free. Premium is required to watch full movies and series or download videos."}
            </div>
          </>
        )}
      </div>

      <div className="tv-panel">
        <div className="tv-panel-title">
          <Download size={20} style={{ verticalAlign: "-3px", marginRight: 8, color: "#750a12" }} />
          Downloads
        </div>
        {downloads.length === 0 ? (
          <div className="tv-panel-text">No downloads yet.</div>
        ) : (
          downloads.map((d) => (
            <div key={d.id} style={{ marginTop: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 17, fontWeight: 800 }}>
                <span>{d.title}</span>
                <span style={{ color: "#9a9a9a" }}>
                  {d.status === "done"
                    ? formatBytes(d.total || 0)
                    : `${Math.round(d.progress || 0)}%`}
                </span>
              </div>
              <div className="tv-cw-bar" style={{ marginTop: 8 }}>
                <div style={{ width: `${d.status === "done" ? 100 : d.progress || 0}%` }} />
              </div>
            </div>
          ))
        )}
      </div>

      <div className="tv-panel">
        <div className="tv-panel-title">
          <Tv size={20} style={{ verticalAlign: "-3px", marginRight: 8, color: "#750a12" }} />
          Account sync
        </div>
        <div className="tv-panel-text" style={{ marginBottom: 14 }}>
          {user
            ? "This TV is linked to your iBlix account. History, My List and Premium status sync automatically."
            : "Link this TV to your phone account to sync history, My List, downloads and Premium."}
        </div>
        <TvFocusable autoFocus className="tv-btn tv-btn-primary" onClick={() => onSync?.()}>
          {user ? "Manage sync" : "Sync account"}
        </TvFocusable>
      </div>

      <TvGallery
        title="My List"
        emptyText="Nothing saved yet — add titles from your phone or the browse screens."
        entries={watchlist.slice(0, 20).map((i) => toEntry(i, onPlay, false))}
      />

      <TvGallery
        title="Continue Watching"
        emptyText="Nothing in progress."
        entries={resumable.slice(0, 20).map((i) => toEntry(i, onPlay, true))}
      />

    </div>
  );
}

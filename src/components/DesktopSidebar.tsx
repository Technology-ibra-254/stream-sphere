import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import HomeIcon from "@/components/icons/HomeIcon";
import ClapperboardPlayIcon from "@/components/icons/ClapperboardPlayIcon";
import DownloadCloudIcon from "@/components/icons/DownloadCloudIcon";
import MeIcon from "@/components/icons/MeIcon";
import { useDownloads } from "@/hooks/use-downloads";
import { Flame } from "lucide-react";
import {
  DEFAULT_WATCHING_PROFILES,
  ProfileAvatarTile,
  useSelectedWatchingProfile,
} from "@/components/ProfileAvatarTile";

const ITEMS = [
  { Icon: HomeIcon, label: "Home", path: "/" },
  { Icon: Flame, label: "The Spotlight", path: "/new-hot" },
  { Icon: ClapperboardPlayIcon, label: "Films & Shows", path: "/films-shows" },
  { Icon: DownloadCloudIcon, label: "Downloads", path: "/downloads" },
  { Icon: MeIcon, label: "My iBlix", path: "/me" },
];

/**
 * Desktop-only vertical sidebar. Uses the same icon set as the mobile bottom
 * nav so the two feel like one product. On watch pages the sidebar auto-hides
 * after 2.5s of inactivity and reappears on any tap/mousemove/keypress — same
 * behaviour as the player controls.
 */
const DesktopSidebar = () => {
  const { pathname } = useLocation();
  const isWatch = pathname.startsWith("/p/watch");
  const downloads = useDownloads();
  const downloadCount = downloads.filter((d) => d.status === "done").length;
  const selectedProfile = useSelectedWatchingProfile();
  const avatarColor = selectedProfile?.color ?? DEFAULT_WATCHING_PROFILES[0].color;
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!isWatch) { setActive(true); return; }
    setActive(true);
    let t: number | undefined;
    const reveal = () => {
      setActive(true);
      if (t) window.clearTimeout(t);
      t = window.setTimeout(() => setActive(false), 2500);
    };
    reveal();
    const opts: AddEventListenerOptions = { passive: true };
    window.addEventListener("mousemove", reveal, opts);
    window.addEventListener("touchstart", reveal, opts);
    window.addEventListener("keydown", reveal);
    window.addEventListener("click", reveal);
    return () => {
      if (t) window.clearTimeout(t);
      window.removeEventListener("mousemove", reveal);
      window.removeEventListener("touchstart", reveal);
      window.removeEventListener("keydown", reveal);
      window.removeEventListener("click", reveal);
    };
  }, [isWatch]);

  return (
    <aside
      className={`hidden md:flex fixed left-3 top-1/2 -translate-y-1/2 z-40 flex-col gap-1.5 rounded-[6px] border border-border bg-card/95 p-2 shadow-2xl transition-all duration-300 ${
        active ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-6 pointer-events-none"
      }`}
    >
      {ITEMS.map((it) => {
        const Icon = it.Icon;
        const base = it.path.split("?")[0];
        return (
          <NavLink
            key={it.label}
            to={it.path}
            end={base === "/"}
            title={it.label}
            className={({ isActive }) =>
              `group relative flex flex-col items-center justify-center gap-0.5 w-14 py-2 rounded-[4px] transition-colors ${
                isActive
                  ? "bg-secondary text-foreground border-l-2 border-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`
            }
          >
            <div className="relative">
              {it.path === "/me" ? (
                <div className="h-[26px] w-[26px] rounded-[4px] transition-transform group-hover:scale-110">
                  <ProfileAvatarTile color={avatarColor} size="xs" />
                </div>
              ) : (
                <Icon
                  className={`transition-transform ${
                    it.label === "Series" ? "h-7 w-7" : "h-[26px] w-[26px]"
                  } group-hover:scale-110`}
                />
              )}
              {it.label === "Downloads" && downloadCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-black flex items-center justify-center shadow-lg shadow-primary/40 border border-background">
                  {downloadCount > 99 ? "99+" : downloadCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-black tracking-tight leading-none">{it.label}</span>
          </NavLink>
        );
      })}
    </aside>
  );
};

export default DesktopSidebar;

import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { useDownloads } from "@/hooks/use-downloads";
import DesktopSidebar from "@/components/DesktopSidebar";
import ClapperboardPlayIcon from "@/components/icons/ClapperboardPlayIcon";
import HomeIcon from "@/components/icons/HomeIcon";
import MeIcon from "@/components/icons/MeIcon";
import DownloadCloudIcon from "@/components/icons/DownloadCloudIcon";
import {
  DEFAULT_WATCHING_PROFILES,
  ProfileAvatarTile,
  useSelectedWatchingProfile,
} from "@/components/ProfileAvatarTile";

const NAV_ITEMS = [
  { icon: HomeIcon, label: "Home", labelKey: "nav.home" as const, path: "/", tint: true },
  { icon: ClapperboardPlayIcon, label: "Films & Shows", labelKey: "nav.filmsShows" as const, path: "/films-shows", tint: true },
  { icon: DownloadCloudIcon, label: "Downloads", labelKey: "nav.downloads" as const, path: "/downloads", tint: false },
  { icon: MeIcon, label: "My iBlix", labelKey: "nav.me" as const, path: "/me", tint: false },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const downloads = useDownloads();
  const downloadCount = downloads.filter((d) => d.status === "done").length;
  const isInstalledApp = useInstalledApp();
  const { t } = useLanguage();
  const selectedProfile = useSelectedWatchingProfile();
  const avatarColor = selectedProfile?.color ?? DEFAULT_WATCHING_PROFILES[0].color;
  const isWatchPage = location.pathname.startsWith("/p/watch");

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    const base = path.split("?")[0];
    return location.pathname === base || location.pathname.startsWith(base + "/");
  };

  if (isWatchPage) return null;

  // Website (browser) mode: no mobile bottom navigation — installed apps only.
  if (!isInstalledApp) return <DesktopSidebar />;

  return (
    <>
      <DesktopSidebar />
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 text-foreground transition-colors duration-200 md:hidden"
      >
        <div className="flex items-end justify-around h-[64px] pb-2 pt-2">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            const showBadge = item.label === "Downloads" && downloadCount > 0;
            const isMyIblix = item.path === "/me";
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.path)}
                className="group relative flex flex-col items-center justify-end gap-1 w-full h-full focus:outline-none"
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-7 rounded-full bg-primary" />
                )}
                <div className="relative">
                  {isMyIblix ? (
                    <div
                      className={`h-[24px] w-[24px] rounded-[4px] transition-transform duration-200 ${
                        active ? "ring-[1.5px] ring-white scale-[1.06]" : "opacity-90"
                      }`}
                    >
                      <ProfileAvatarTile color={avatarColor} size="xs" />
                    </div>
                  ) : (
                    <Icon
                      className={`h-[24px] w-[24px] transition-transform duration-200 ${
                        active ? "text-foreground scale-[1.06]" : "text-muted-foreground"
                      }`}
                    />
                  )}
                  {showBadge && (
                    <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-black flex items-center justify-center border border-background">
                      {downloadCount > 99 ? "99+" : downloadCount}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[10px] leading-none tracking-[0.01em] transition-colors ${
                    active ? "text-foreground font-bold" : "text-muted-foreground font-medium"
                  }`}
                >
                  {t(item.labelKey)}
                </span>

              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default BottomNav;

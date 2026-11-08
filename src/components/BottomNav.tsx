import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { useDownloads } from "@/hooks/use-downloads";
import DesktopSidebar from "@/components/DesktopSidebar";
import ClapperboardPlayIcon from "@/components/icons/ClapperboardPlayIcon";
import HomeIcon from "@/components/icons/HomeIcon";
import SeriesStackIcon from "@/components/icons/SeriesStackIcon";
import MeIcon from "@/components/icons/MeIcon";
import DownloadCloudIcon from "@/components/icons/DownloadCloudIcon";

const NAV_ITEMS = [
  { icon: HomeIcon, label: "Home", labelKey: "nav.home" as const, path: "/", tint: true },
  { icon: ClapperboardPlayIcon, label: "Movies", labelKey: "nav.movies" as const, path: "/browse?type=movie", tint: true },
  { icon: SeriesStackIcon, label: "Series", labelKey: "nav.series" as const, path: "/browse?type=tv", tint: true },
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
        className="fixed bottom-0 left-0 right-0 z-50 border-t text-foreground transition-[background-color,border-color,box-shadow] duration-500 md:hidden"
        style={{
          backgroundColor: "hsl(var(--background))",
          backgroundImage: "linear-gradient(0deg, hsl(var(--background)) 0%, rgba(var(--hero-ambient), 0.18) 100%)",
          borderColor: "rgba(var(--hero-ambient), 0.32)",
          boxShadow: "0 -8px 28px rgba(var(--hero-ambient), 0.12)",
        }}
      >
        <div className="flex items-end justify-around h-[72px] pb-2 pt-2.5">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            const showBadge = item.label === "Downloads" && downloadCount > 0;
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.path)}
                className="group relative flex flex-col items-center justify-end gap-1 w-full h-full focus:outline-none"
              >
                <div className="relative">
                  <Icon
                    className={`transition-all duration-200 ${
                      item.label === "Series" ? "h-[32px] w-[32px]" : "h-[26px] w-[26px]"
                    } ${active ? "text-foreground scale-[1.08]" : "text-muted-foreground"}`}
                    style={active ? { color: "rgb(var(--hero-ambient))" } : undefined}
                  />
                  {showBadge && (
                    <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-black flex items-center justify-center border border-background">
                      {downloadCount > 99 ? "99+" : downloadCount}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[10.5px] leading-none tracking-[0.01em] transition-colors ${
                    active ? "text-foreground font-black" : "text-muted-foreground font-extrabold"
                  }`}
                  style={active ? { color: "rgb(var(--hero-ambient))" } : undefined}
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

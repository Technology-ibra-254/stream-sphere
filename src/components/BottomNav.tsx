import { useLocation, useNavigate } from "react-router-dom";
import { Home, Clapperboard, Tv, Download, User, Search } from "lucide-react";
import { useInstalledApp } from "@/hooks/use-installed-app";
import DesktopSidebar from "@/components/DesktopSidebar";

const NAV_ITEMS = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Clapperboard, label: "Movies", path: "/browse?type=movie" },
  { icon: Tv, label: "Series", path: "/browse?type=tv" },
  { icon: Download, label: "Downloads", path: "/downloads" },
  { icon: User, label: "Me", path: "/me" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  useInstalledApp();

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    const base = path.split("?")[0];
    return location.pathname === base || location.pathname.startsWith(base + "/");
  };

  return (
    <>
      <DesktopSidebar />
      <button
        onClick={() => navigate("/search")}
        aria-label="Search"
        className="fixed md:hidden bottom-20 left-4 z-40 w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/30 hover:bg-primary/90 active:scale-95 transition-all"
      >
        <Search className="h-5 w-5" />
      </button>
      <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background border-t border-border text-foreground">
        <div className="flex items-end justify-around h-[72px] pb-2 pt-2.5">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.path)}
                className="group relative flex flex-col items-center justify-end gap-1 w-full h-full focus:outline-none"
              >
                <Icon
                  strokeWidth={active ? 2.25 : 1.75}
                  fill={active ? "currentColor" : "none"}
                  className={`h-[26px] w-[26px] transition-all duration-200 ${
                    active ? "text-primary scale-105" : "text-muted-foreground"
                  }`}
                />
                <span
                  className={`text-[11px] leading-none tracking-[0.02em] transition-colors ${
                    active ? "text-primary font-semibold" : "text-muted-foreground font-medium"
                  }`}
                >
                  {item.label}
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

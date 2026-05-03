import { useLocation, useNavigate } from "react-router-dom";
import { Home, Film, Tv, Radio, User, Search } from "lucide-react";
import { motion } from "framer-motion";
import { useInstalledApp } from "@/hooks/use-installed-app";

const NAV_ITEMS = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Film, label: "Movies", path: "/browse?type=movie" },
  { icon: Tv, label: "Series", path: "/browse?type=tv" },
  { icon: Radio, label: "Live", path: "/live" },
  { icon: User, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isInstalledApp = useInstalledApp();

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname + location.search === path || (location.pathname.startsWith(path.split("?")[0]) && path !== "/");
  };

  // Installed app: red bar with white icons regardless of theme.
  // Web/browser: keep neutral background but with red active accents.
  const barClass = isInstalledApp
    ? "bg-primary border-t border-primary text-primary-foreground"
    : "bg-background border-t border-border text-foreground";

  return (
    <>
      {/* Floating search FAB — bottom-left, mobile only */}
      <button
        onClick={() => navigate("/search")}
        aria-label="Search"
        className="fixed md:hidden bottom-20 left-4 z-40 w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/30 hover:bg-primary/90 active:scale-95 transition-all"
      >
        <Search className="h-5 w-5" />
      </button>
      <nav className={`fixed bottom-0 left-0 right-0 z-50 md:hidden ${barClass}`}>
        <div className="flex items-center justify-around h-14">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            const activeColor = isInstalledApp ? "text-primary-foreground" : "text-primary";
            const inactiveColor = isInstalledApp ? "text-primary-foreground/70" : "text-foreground";
            const indicatorColor = isInstalledApp ? "bg-primary-foreground" : "bg-primary";
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.path)}
                className="relative flex flex-col items-center justify-center gap-0.5 w-full h-full"
              >
                {active && (
                  <motion.div
                    layoutId="bottomNavIndicator"
                    className={`absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full ${indicatorColor}`}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
                <item.icon
                  strokeWidth={active ? 2.8 : 2.4}
                  className={`h-[22px] w-[22px] transition-colors ${active ? activeColor : inactiveColor}`}
                />
                <span className={`text-[10px] font-extrabold transition-colors ${active ? activeColor : inactiveColor}`}>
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

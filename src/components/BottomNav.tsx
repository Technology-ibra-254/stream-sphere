import { useLocation, useNavigate } from "react-router-dom";
import { Home, Film, Tv, Radio, User, Search } from "lucide-react";
import { motion } from "framer-motion";
import { useInstalledApp } from "@/hooks/use-installed-app";

const NAV_ITEMS = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Film, label: "Movies", path: "/browse?type=movie" },
  { icon: Tv, label: "Series", path: "/browse?type=tv" },
  { icon: Radio, label: "Live TV", path: "/live" },
  { icon: User, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  useInstalledApp();

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname + location.search === path || (location.pathname.startsWith(path.split("?")[0]) && path !== "/");
  };

  // Neutral bar with red active accents on all surfaces.
  const barClass = "bg-background border-t border-border text-foreground";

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
        <div className="flex items-end justify-around h-20 pb-2 pt-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            const activeColor = "text-primary";
            const inactiveColor = "text-muted-foreground";
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.path)}
                className="relative flex flex-col items-center justify-end gap-1 w-full h-full"
              >
                {/* M3 active pill indicator behind icon */}
                <div className="relative flex items-center justify-center h-8 w-16">
                  {active && (
                    <motion.div
                      layoutId="bottomNavIndicator"
                      className="absolute inset-0 rounded-full bg-primary/15"
                      transition={{ type: "spring", stiffness: 500, damping: 32 }}
                    />
                  )}
                  <item.icon
                    strokeWidth={active ? 2.4 : 2}
                    className={`relative h-6 w-6 transition-colors ${active ? activeColor : inactiveColor}`}
                  />
                </div>
                <span className={`text-[11px] font-medium tracking-[0.02em] transition-colors ${active ? activeColor : inactiveColor}`}>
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

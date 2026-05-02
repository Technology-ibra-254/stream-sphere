import { useLocation, useNavigate } from "react-router-dom";
import { Home, Film, Tv, Compass, User } from "lucide-react";
import { motion } from "framer-motion";

const NAV_ITEMS = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Film, label: "Movies", path: "/browse?type=movie" },
  { icon: Tv, label: "Series", path: "/browse?type=tv" },
  { icon: Compass, label: "Browse", path: "/browse" },
  { icon: User, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname + location.search === path || location.pathname.startsWith(path.split("?")[0]) && path !== "/";
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background border-t border-border">
      <div className="flex items-center justify-around h-14">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.path);
          return (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className="relative flex flex-col items-center justify-center gap-0.5 w-full h-full"
            >
              {active && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary rounded-full"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <item.icon
                strokeWidth={active ? 2.8 : 2.4}
                className={`h-[22px] w-[22px] transition-colors ${active ? "text-primary fill-primary/20" : "text-foreground"}`}
              />
              <span className={`text-[10px] font-extrabold transition-colors ${active ? "text-primary" : "text-foreground"}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;

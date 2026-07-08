import { NavLink } from "react-router-dom";
import { House, Film, Tv, ArrowDownToLine, CircleUser, Search, Compass } from "lucide-react";
import SettingsGearIcon from "@/components/icons/SettingsGearIcon";
const Settings = SettingsGearIcon;

const ITEMS = [
  { icon: House, label: "Home", path: "/" },
  { icon: Search, label: "Search", path: "/search" },
  { icon: Film, label: "Movies", path: "/browse?type=movie" },
  { icon: Tv, label: "Series", path: "/browse?type=tv" },
  { icon: Compass, label: "Browse", path: "/browse" },
  { icon: ArrowDownToLine, label: "Downloads", path: "/downloads" },
  { icon: CircleUser, label: "Me", path: "/me" },
  { icon: Settings, label: "Settings", path: "/settings" },
];

/**
 * Desktop-only vertical sidebar. Floats on the left, doesn't shift layout.
 * Hidden on mobile — BottomNav handles mobile navigation.
 */
const DesktopSidebar = () => {
  return (
    <aside className="hidden md:flex fixed left-3 top-1/2 -translate-y-1/2 z-40 flex-col gap-1 rounded-2xl border border-border bg-background/80 backdrop-blur-xl p-2 shadow-xl">
      {ITEMS.map((it) => {
        const base = it.path.split("?")[0];
        const Icon = it.icon;
        return (
          <NavLink
            key={it.label}
            to={it.path}
            end={base === "/"}
            title={it.label}
            className={({ isActive }) =>
              `group flex items-center justify-center w-11 h-11 rounded-xl transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`
            }
          >
            <Icon className="h-5 w-5" strokeWidth={2.4} absoluteStrokeWidth />
          </NavLink>
        );
      })}
    </aside>
  );
};

export default DesktopSidebar;

import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Search, X, Info, Compass, Heart, ChevronRight, ChevronDown, User as UserIcon } from "lucide-react";
import SettingsGearIcon from "@/components/icons/SettingsGearIcon";
import HomeIcon from "@/components/icons/HomeIcon";
import ClapperboardPlayIcon from "@/components/icons/ClapperboardPlayIcon";
import SeriesStackIcon from "@/components/icons/SeriesStackIcon";
import DownloadCloudIcon from "@/components/icons/DownloadCloudIcon";
import PrivacyShieldIcon from "@/components/icons/PrivacyShieldIcon";
import TermsClipboardIcon from "@/components/icons/TermsClipboardIcon";
const Settings = SettingsGearIcon;
import { motion, AnimatePresence } from "framer-motion";
import logo from "@/assets/logo.png";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/use-profile";
import CategoriesSheet from "@/components/CategoriesSheet";

const SEARCH_PLACEHOLDERS = [
  "Search movies...",
  "Search TV shows...",
  "Search actors...",
  "What do you want to watch?",
  "Try 'Avengers'...",
  "Try 'Breaking Bad'...",
];

const NAV_LINKS = [
  { label: "Home", to: "/", match: (p: string, s: string) => p === "/" && !s.includes("sort=") },
  { label: "Movies", to: "/browse?type=movie", match: (p: string, s: string) => p.startsWith("/browse") && s.includes("type=movie") },
  { label: "Series", to: "/browse?type=tv", match: (p: string, s: string) => p.startsWith("/browse") && s.includes("type=tv") },
  { label: "Trending", to: "/browse?sort=trending", match: (p: string, s: string) => p.startsWith("/browse") && s.includes("sort=trending") },
  { label: "Popular", to: "/browse?sort=popular", match: (p: string, s: string) => p.startsWith("/browse") && s.includes("sort=popular") },
];

interface MenuSection {
  title?: string;
  items: Array<{ label: string; to: string; icon: React.ComponentType<any> }>;
}

const MENU_SECTIONS: MenuSection[] = [
  {
    title: "Browse",
    items: [
      { label: "Home", to: "/", icon: HomeIcon },
      { label: "Movies", to: "/browse?type=movie", icon: ClapperboardPlayIcon },
      { label: "TV Series", to: "/browse?type=tv", icon: SeriesStackIcon },
      { label: "Browse All", to: "/browse", icon: Compass },
    ],
  },
  {
    title: "Library",
    items: [
      { label: "My List", to: "/me", icon: Heart },
      { label: "Downloads", to: "/downloads", icon: DownloadCloudIcon },
      { label: "Settings", to: "/settings", icon: Settings },
    ],
  },
  {
    title: "Help",
    items: [
      { label: "Privacy Policy", to: "/privacy", icon: PrivacyShieldIcon },
      { label: "Terms of Service", to: "/terms", icon: TermsClipboardIcon },
      { label: "About", to: "/about", icon: Info },
    ],
  },
];

const Navbar = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const isInstalledApp = useInstalledApp();
  const { user } = useAuth();
  const { profile } = useProfile();
  const inputRef = useRef<HTMLInputElement>(null);

  const displayName = profile?.display_name || (user ? (user.email?.split("@")[0] || "User") : "Guest");
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || "";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % SEARCH_PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      inputRef.current?.blur();
    }
  };

  // Header is homepage-only — every other page relies on the bottom nav.
  if (!isHome) return null;

  return (
    <>
      <CategoriesSheet open={categoriesOpen} onClose={() => setCategoriesOpen(false)} />
      <nav className={`fixed top-0 left-0 right-0 z-50 border-b transition-all duration-300 ${scrolled ? "bg-background/30 backdrop-blur-md border-border/20" : "bg-transparent backdrop-blur-none border-transparent"}`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-14 items-center gap-3">
            <Link to="/" className="flex flex-col leading-none flex-shrink-0">
              <span className="logo-red text-2xl font-black tracking-tight leading-none">iBlix</span>
              <span className="text-white/60 text-[10px] font-bold tracking-wide leading-none mt-0.5">movie streams</span>
            </Link>

            <div className="flex-1" />

            <div className="hidden md:flex items-center gap-6">
              {NAV_LINKS.map((link) => (
                <Link key={link.to} to={link.to} className="text-sm font-bold text-muted-foreground hover:text-foreground transition-colors">
                  {link.label}
                </Link>
              ))}
              <button
                onClick={() => setCategoriesOpen(true)}
                className="flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
              >
                Categories <ChevronDown className="h-4 w-4" />
              </button>
            </div>


            {/* Netflix-style search — only on Home. Icon collapses to expanding input. */}
            {isHome && (
              <div className="flex items-center flex-shrink-0">
                <AnimatePresence initial={false} mode="wait">
                  {searchOpen ? (
                    <motion.form
                      key="search-input"
                      onSubmit={handleSearch}
                      initial={{ width: 40, opacity: 0 }}
                      animate={{ width: 240, opacity: 1 }}
                      exit={{ width: 40, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="relative overflow-hidden"
                    >
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
                      <input
                        ref={inputRef}
                        autoFocus
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onBlur={() => { if (!searchQuery) setSearchOpen(false); }}
                        placeholder={SEARCH_PLACEHOLDERS[placeholderIndex]}
                        className="w-full h-9 bg-black/70 border border-white/40 pl-9 pr-9 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-white"
                      />
                      <button
                        type="button"
                        onClick={() => { setSearchQuery(""); setSearchOpen(false); }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
                        aria-label="Close search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </motion.form>
                  ) : (
                    <motion.button
                      key="search-btn"
                      onClick={() => setSearchOpen(true)}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="h-9 w-9 flex items-center justify-center text-foreground/90 hover:text-foreground"
                      aria-label="Open search"
                    >
                      <Search className="h-5 w-5" strokeWidth={2.4} />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            )}

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => navigate(user ? "/me" : "/profile")}
                aria-label="Profile"
                className="h-9 w-9 rounded-full overflow-hidden ring-2 ring-white/20 hover:ring-primary/70 transition-all bg-neutral-800 flex items-center justify-center"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                ) : (
                  <UserIcon className="h-4 w-4 text-white/80" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile tab bar: Home / Movies / Series / Trending / Popular */}
          {(isHome || location.pathname.startsWith("/browse")) && (
            <div className="md:hidden flex items-center gap-5 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-2 pt-0.5">
              {NAV_LINKS.map((link) => {
                const active = link.match(location.pathname, location.search);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="relative flex-shrink-0 pb-1.5 focus:outline-none"
                  >
                    <span
                      className={`text-[15px] tracking-tight transition-colors ${
                        active
                          ? "text-white font-extrabold"
                          : "text-neutral-400 font-bold"
                      }`}
                    >
                      {link.label}
                    </span>
                    {active && (
                      <motion.span
                        layoutId="nav-tab-underline"
                        className="absolute left-0 right-0 -bottom-0.5 h-[3px] rounded-full bg-white"
                        transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      />
                    )}
                  </Link>
                );
              })}
              <button
                onClick={() => setCategoriesOpen(true)}
                className="relative flex-shrink-0 pb-1.5 focus:outline-none flex items-center gap-1 text-[15px] font-bold tracking-tight text-neutral-400 hover:text-white transition-colors"
              >
                Categories <ChevronDown className="h-4 w-4" />
              </button>
            </div>

          )}
        </div>
      </nav>
    </>
  );
};

export default Navbar;

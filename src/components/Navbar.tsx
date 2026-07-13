import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Search, X, Info, Compass, Heart, ChevronRight, User as UserIcon } from "lucide-react";
import SettingsGearIcon from "@/components/icons/SettingsGearIcon";
import MenuIcon from "@/components/icons/MenuIcon";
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

const SEARCH_PLACEHOLDERS = [
  "Search movies...",
  "Search TV shows...",
  "Search actors...",
  "What do you want to watch?",
  "Try 'Avengers'...",
  "Try 'Breaking Bad'...",
];

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "Movies", to: "/browse?type=movie" },
  { label: "TV Series", to: "/browse?type=tv" },
  { label: "Browse", to: "/browse" },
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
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

  return (
    <>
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

              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="flex items-center justify-center rounded-md p-1.5 bg-gradient-to-br from-red-500 via-orange-500 to-yellow-400 text-white hover:opacity-90 transition-opacity relative w-8 h-8"
              >
                <AnimatePresence mode="wait">
                  {mobileOpen ? (
                    <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                      <X className="h-5 w-5" strokeWidth={2.5} />
                    </motion.div>
                  ) : (
                    <motion.div key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                      <MenuIcon size={20} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-[85%] max-w-sm bg-gradient-to-b from-neutral-900 via-neutral-800 to-neutral-900 border-l border-white/10 md:hidden overflow-y-auto"
            >
              {/* Hero header — Netflix style */}
              <div className="relative px-6 pt-8 pb-6 border-b border-white/10">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-md bg-primary/90 flex items-center justify-center text-white shadow-lg overflow-hidden">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                  ) : (
                    <UserIcon className="h-8 w-8 text-white/80" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-white font-extrabold text-lg leading-tight">{displayName}</p>
                    <button
                      onClick={() => { setMobileOpen(false); navigate("/me"); }}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Manage Profile →
                    </button>
                  </div>
                </div>
              </div>

              {/* Netflix-style partitioned menu */}
              <div className="px-4 py-5">
                {MENU_SECTIONS.map((section, sectionIndex) => (
                  <div key={section.title ?? `section-${sectionIndex}`} className="mb-5 last:mb-0">
                    {section.title && (
                      <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-widest text-white/40">
                        {section.title}
                      </p>
                    )}
                    <div className="bg-white/5 rounded-2xl overflow-hidden border border-white/5">
                      {section.items.map((link, i) => (
                        <motion.div
                          key={link.label}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: (sectionIndex * 0.08) + (i * 0.03) }}
                        >
                          <Link
                            to={link.to}
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center gap-4 px-4 py-3.5 text-white/90 hover:text-white hover:bg-white/5 active:bg-white/10 transition-colors border-b border-white/5 last:border-b-0"
                          >
                            <link.icon className="h-5 w-5 text-white/70" strokeWidth={2} />
                            <span className="text-[15px] font-semibold tracking-tight flex-1">{link.label}</span>
                            <ChevronRight className="h-4 w-4 text-white/30" />
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-6 py-6 border-t border-white/10 mt-4">
                <p className="text-[10px] tracking-[0.3em] uppercase text-white/40 font-bold">iBlix · Stream Freely</p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;

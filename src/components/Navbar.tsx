import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Search, X, Info, Compass, Heart, HelpCircle, ChevronRight, ChevronDown, ChevronUp, Cast, Menu, Layers, User as UserIcon, Bell, Coins, Download, Loader2, Sun, Moon, Flame } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import type { TranslationKey } from "@/lib/i18n";
import SettingsGearIcon from "@/components/icons/SettingsGearIcon";
import HomeIcon from "@/components/icons/HomeIcon";
import ClapperboardPlayIcon from "@/components/icons/ClapperboardPlayIcon";
import SeriesStackIcon from "@/components/icons/SeriesStackIcon";
import DownloadCloudIcon from "@/components/icons/DownloadCloudIcon";
import PrivacyShieldIcon from "@/components/icons/PrivacyShieldIcon";
import TermsClipboardIcon from "@/components/icons/TermsClipboardIcon";
const Settings = SettingsGearIcon;
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/use-profile";
import { useNotificationInbox } from "@/hooks/use-notifications";
import CoinBalanceButton from "@/components/CoinBalanceButton";
import UpdateDialog from "@/components/UpdateDialog";
import { canCheckForNativeUpdates, checkForUpdate, type UpdateManifest } from "@/services/app-updater";
import { toast } from "sonner";
import { CATEGORIES, categoryHref } from "@/lib/categories";
import { plexhd, type PlexHDSearchItem } from "@/services/plexhd";
import { encodeDetail } from "@/hooks/use-plexhd";
import iblixLogo from "@/assets/iblix-logo-new.png";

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
  { label: "The Spotlight", to: "/new-hot", match: (p: string) => p === "/new-hot" },
];

const PILL_LINKS = [
  { label: "The Spotlight", to: "/new-hot", match: (p: string) => p === "/new-hot" },
  { label: "Series", to: "/browse?type=tv", match: (p: string, s: string) => p.startsWith("/browse") && s.includes("type=tv") },
  { label: "Films", to: "/browse?type=movie", match: (p: string, s: string) => p.startsWith("/browse") && s.includes("type=movie") },
];

interface MenuSection {
  title?: TranslationKey;
  items: Array<{ label: TranslationKey; to: string; icon: React.ComponentType<any> }>;
}

const MENU_SECTIONS: MenuSection[] = [
  {
    title: "menu.browse",
    items: [
      { label: "nav.home", to: "/", icon: HomeIcon },
      { label: "nav.spotlight", to: "/new-hot", icon: Flame },
      { label: "nav.movies", to: "/browse?type=movie", icon: ClapperboardPlayIcon },
      { label: "nav.series", to: "/browse?type=tv", icon: SeriesStackIcon },
      { label: "menu.browseAll", to: "/browse", icon: Compass },
    ],
  },
  {
    title: "menu.library",
    items: [
      { label: "menu.myList", to: "/me", icon: Heart },
      { label: "nav.downloads", to: "/downloads", icon: DownloadCloudIcon },
      { label: "menu.rewardsCenter", to: "/rewards", icon: Coins },
      { label: "settings.title", to: "/settings", icon: Settings },
    ],
  },
  {
    title: "menu.help",
    items: [
      { label: "settings.helpCenter", to: "/help", icon: HelpCircle },
      { label: "settings.privacy", to: "/privacy", icon: PrivacyShieldIcon },
      { label: "settings.terms", to: "/terms", icon: TermsClipboardIcon },
      { label: "settings.section.about", to: "/about", icon: Info },
    ],
  },
];

const Navbar = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateManifest, setUpdateManifest] = useState<UpdateManifest>();
  const catRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const isPlayer =
    location.pathname.startsWith("/p/movie") ||
    location.pathname.startsWith("/p/tv");
  const isInstalledApp = useInstalledApp();
  const { user, loading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount } = useNotificationInbox();
  const { profile } = useProfile();
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const canCheckAndroidUpdate = canCheckForNativeUpdates();
  const normalizedSuggestionQuery = debouncedSearchQuery.trim().toLowerCase();
  const currentSuggestionQuery = searchQuery.trim().toLowerCase();
  const suggestionsMatchInput = normalizedSuggestionQuery === currentSuggestionQuery;
  const suggestionsQuery = useQuery({
    queryKey: ["navbar-catalog-suggestions", normalizedSuggestionQuery],
    queryFn: () => plexhd.search(normalizedSuggestionQuery, 1),
    enabled: isHome && searchOpen && !!user && !authLoading && normalizedSuggestionQuery.length >= 2,
    staleTime: 30 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    retry: false,
  });
  const suggestions = (suggestionsQuery.data?.items ?? [])
    .filter((item) => (item.type === 1 || item.type === 2) && !!item.detailPath)
    .slice(0, 6);

  const displayName = profile?.display_name || (user ? (user.email?.split("@")[0] || "User") : "Guest");
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || "";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the drawer whenever the route changes (after navigation finishes).
  useEffect(() => {
    setMenuOpen(false);
    setCatOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!user && searchOpen) {
      setSearchOpen(false);
      setSearchQuery("");
    }
  }, [user, searchOpen]);

  // Close the categories dropdown on outside click or Escape key.
  useEffect(() => {
    const onPointer = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setCatOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCatOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer as any);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer as any);
      document.removeEventListener("keydown", onKey);
    };
  }, []);


  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % SEARCH_PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const query = searchQuery.trim();
    setActiveSuggestionIndex(0);
    if (query.length < 2) {
      setDebouncedSearchQuery("");
      return;
    }
    const timeout = window.setTimeout(() => setDebouncedSearchQuery(query), 300);
    return () => window.clearTimeout(timeout);
  }, [searchQuery]);

  // Lock background page scroll while the categories dropdown is open.
  useEffect(() => {
    if (catOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [catOpen]);



  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (authLoading) return;
    if (!user) {
      navigate("/profile?view=signin");
      setSearchQuery("");
      setSearchOpen(false);
      return;
    }
    if (searchQuery.trim()) {
      navigate(`/catalog-search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      inputRef.current?.blur();
    }
  };

  const openSuggestion = (item: PlexHDSearchItem) => {
    if (authLoading) return;
    if (!user) {
      navigate("/profile?view=signin");
      setSearchQuery("");
      setSearchOpen(false);
      return;
    }
    const mediaType = item.type === 2 ? "tv" : "movie";
    navigate(`/p/watch/${mediaType}/${encodeDetail(item.detailPath)}`);
    setSearchQuery("");
    setSearchOpen(false);
    setActiveSuggestionIndex(0);
  };

  const handleSuggestionKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setSearchQuery("");
      setSearchOpen(false);
      return;
    }
    if (!suggestions.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestionIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestionIndex((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
      event.preventDefault();
      openSuggestion(suggestions[activeSuggestionIndex]);
    }
  };

  const handleCheckAndroidUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setMenuOpen(false);
    try {
      const status = await checkForUpdate();
      if (status.hasUpdate && status.manifest) setUpdateManifest(status.manifest);
      else toast.success(t("settings.upToDate"));
    } catch {
      toast.error(t("settings.updateFailed"));
    } finally {
      setCheckingUpdate(false);
    }
  };

  const isMenuItemActive = (to: string) => {
    const [path, query] = to.split("?");
    if (path !== location.pathname) return false;
    if (!query) return true;
    const params = new URLSearchParams(query);
    const locParams = new URLSearchParams(location.search);
    return [...params.entries()].every(([k, v]) => locParams.get(k) === v);
  };

  // Header is homepage-only — every other page relies on the bottom nav.
  // On player pages we still show the profile + hamburger.
  if (!isHome && !isPlayer) return null;

  return (
    <>
      <nav
        className={`fixed left-0 right-0 top-0 z-50 ${isHome ? "border-b-0" : "border-b border-foreground/10"} backdrop-blur-xl transition-all duration-300 ${scrolled ? "shadow-lg shadow-black/10" : ""}`}
        style={{
          backgroundColor: scrolled ? "hsl(var(--background))" : "transparent",
          backgroundImage: scrolled
            ? "linear-gradient(90deg, rgba(var(--hero-ambient), 0.38) 0%, transparent 75%)"
            : "linear-gradient(180deg, rgba(var(--hero-ambient), 0.32) 0%, transparent 100%)",
        }}
      >
        <div className="mx-auto max-w-[1600px] px-4 sm:px-7">
          <div className="relative flex h-16 items-center gap-4">
            {/* Mobile hamburger */}
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden h-9 w-9 -ml-1 flex items-center justify-center text-foreground/90 hover:text-foreground flex-shrink-0"
            >
              <Menu className="h-[24px] w-[24px]" strokeWidth={2.2} />
            </button>

            {/* iBlix wordmark */}
            {!isPlayer && (
              <Link to="/" aria-label="iBlix home" className="flex-shrink-0">
                <img src={iblixLogo} alt="iBlix" className="h-8 w-auto sm:h-9" />
              </Link>
            )}

            <div className="hidden items-center gap-5 md:flex lg:gap-7">
              {NAV_LINKS.map((link) => {
                const active = link.match(location.pathname, location.search);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={active ? "page" : undefined}
                    className={`relative whitespace-nowrap py-2 text-[13px] transition-colors after:absolute after:bottom-0 after:left-0 after:h-0.5 after:bg-primary after:transition-all ${
                      active
                        ? "font-extrabold text-foreground after:w-full"
                        : "font-semibold text-foreground/70 after:w-0 hover:text-foreground hover:after:w-full"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            <div className="flex-1" />

            {user && (
              <CoinBalanceButton compact />
            )}

            {user && (
              <button
                type="button"
                onClick={() => navigate("/notifications")}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                title="Notifications"
                className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center text-foreground/90 hover:text-foreground"
              >
                <Bell className="h-[21px] w-[21px]" strokeWidth={2.2} />
                {unreadCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 min-w-4 h-4 rounded-full bg-primary px-1 text-[9px] font-black leading-4 text-primary-foreground">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={() => navigate("/link")}
              aria-label="Cast to TV"
              className="h-9 w-9 flex items-center justify-center text-foreground/90 hover:text-foreground flex-shrink-0"
            >
              <Cast className="h-[22px] w-[22px]" strokeWidth={2.2} />
            </button>

            <div ref={searchRef} className="flex items-center flex-shrink-0">
              <AnimatePresence initial={false} mode="wait">
                {searchOpen ? (
                  <motion.form
                    key="search-input"
                    onSubmit={handleSearch}
                    initial={{ width: 40, opacity: 0 }}
                    animate={{ width: 200, opacity: 1 }}
                    exit={{ width: 40, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="relative"
                  >
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      ref={inputRef}
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={handleSuggestionKeyDown}
                      onBlur={() => { if (!searchQuery) setSearchOpen(false); }}
                      aria-autocomplete="list"
                      aria-expanded={isHome && searchOpen && searchQuery.trim().length >= 2}
                      aria-controls="navbar-search-suggestions"
                      aria-activedescendant={suggestions.length ? `navbar-search-option-${activeSuggestionIndex}` : undefined}
                      placeholder={SEARCH_PLACEHOLDERS[placeholderIndex]}
                      className="w-full h-9 bg-card border border-border pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary rounded-[3px]"
                    />
                    <button
                      type="button"
                      onClick={() => { setSearchQuery(""); setSearchOpen(false); }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label="Close search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    {isHome && !!user && searchQuery.trim().length >= 2 && (
                      <div
                        id="navbar-search-suggestions"
                        role="listbox"
                        aria-label="Movie and series suggestions"
                        className="fixed left-1/2 right-auto top-[calc(var(--safe-top)+4.5rem)] z-[70] mt-2 max-h-[min(70vh,560px)] w-[calc(100vw-2rem)] max-w-[420px] -translate-x-1/2 overflow-y-auto rounded-xl border border-border bg-card text-card-foreground shadow-2xl sm:max-w-[36rem]"
                      >
                        {!suggestionsMatchInput || (suggestionsQuery.isFetching && suggestions.length === 0) ? (
                          <div className="flex items-center gap-2 px-4 py-5 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            Finding titles…
                          </div>
                        ) : suggestionsQuery.isError ? (
                          <p className="px-4 py-5 text-sm text-muted-foreground">
                            Suggestions couldn&apos;t load. Press Enter to search the catalog.
                          </p>
                        ) : suggestions.length > 0 ? (
                          <div className="p-1.5">
                            {suggestions.map((item, index) => (
                              <button
                                key={item.detailPath}
                                id={`navbar-search-option-${index}`}
                                type="button"
                                role="option"
                                aria-selected={index === activeSuggestionIndex}
                                onMouseEnter={() => setActiveSuggestionIndex(index)}
                                onClick={() => openSuggestion(item)}
                                className={`flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors ${
                                  index === activeSuggestionIndex ? "bg-secondary" : "hover:bg-secondary/70"
                                }`}
                              >
                                <img
                                  src={item.imageUrl || "/placeholder.svg"}
                                  alt=""
                                  className="h-[66px] w-11 shrink-0 rounded object-cover"
                                  loading="lazy"
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-bold text-foreground">{item.title}</span>
                                  <span className="mt-1 block text-xs text-muted-foreground">
                                    {item.type === 2 ? "Series" : "Movie"}
                                    {item.releaseDate ? ` · ${item.releaseDate.slice(0, 4)}` : ""}
                                  </span>
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                              </button>
                            ))}
                          </div>
                        ) : !suggestionsQuery.isFetching ? (
                          <p className="px-4 py-5 text-sm text-muted-foreground">No matching titles found.</p>
                        ) : null}
                        {suggestions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              navigate(`/catalog-search?q=${encodeURIComponent(searchQuery.trim())}`);
                              setSearchQuery("");
                              setSearchOpen(false);
                            }}
                            className="w-full border-t border-border px-4 py-3 text-left text-xs font-bold text-primary hover:bg-secondary/70"
                          >
                            Search all results for “{searchQuery.trim()}”
                          </button>
                        )}
                      </div>
                    )}
                  </motion.form>
                ) : (
                  <motion.button
                    key="search-btn"
                    onClick={() => {
                      if (authLoading) return;
                      if (user) setSearchOpen(true);
                      else navigate("/profile?view=signin");
                    }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="h-9 w-9 flex items-center justify-center text-foreground/90 hover:text-foreground"
                    aria-label="Open search"
                  >
                    <Search className="h-[22px] w-[22px]" strokeWidth={2.4} />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="hidden md:flex h-9 w-9 items-center justify-center text-foreground/90 hover:text-foreground flex-shrink-0 transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="h-[20px] w-[20px]" strokeWidth={2.2} />
              ) : (
                <Moon className="h-[20px] w-[20px]" strokeWidth={2.2} />
              )}
            </button>

            <button
              onClick={() => navigate(user ? "/me" : "/profile")}
              aria-label="Profile"
              className="h-8 w-8 rounded-full overflow-hidden bg-sky-700 flex items-center justify-center flex-shrink-0"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
              ) : (
                <UserIcon className="h-4 w-4 text-white/90" />
              )}
            </button>
          </div>

          {/* Pill chips: Series / Films / Categories */}
          {(isHome || location.pathname.startsWith("/browse")) && (
            <div className="md:hidden flex items-center gap-2.5 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-3 pt-0.5">
              {PILL_LINKS.map((link) => {
                const active = link.match(location.pathname, location.search);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`flex-shrink-0 rounded-full border px-5 py-1.5 text-[15px] font-semibold transition-colors ${
                      active
                        ? "border-foreground/70 bg-foreground/10 text-foreground"
                        : "border-foreground/25 text-foreground/90"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <div className="relative flex-shrink-0" ref={catRef}>
                <button
                  onClick={() => setCatOpen((o) => !o)}
                  aria-expanded={catOpen}
                  aria-label="Browse categories"
                  className={`flex items-center gap-1.5 rounded-full border px-5 py-1.5 text-[15px] font-semibold transition-colors ${
                    catOpen
                      ? "border-foreground bg-foreground/10 text-foreground"
                      : "border-foreground/25 text-foreground/90"
                  }`}
                >
                  Categories
                  <ChevronDown className={`h-[18px] w-[18px] transition-transform duration-200 ${catOpen ? "rotate-180" : ""}`} />
                </button>

                <AnimatePresence>
                  {catOpen && (
                    <>
                      <motion.div
                        key="cat-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        onClick={() => setCatOpen(false)}
                        className="fixed inset-0 z-[45] bg-black/50"
                        aria-hidden="true"
                      />
                      <motion.div
                        key="cat-panel"
                        initial={{ opacity: 0, y: -16, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -24, scale: 0.97 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="fixed left-0 right-0 top-16 z-[55] mx-auto max-w-md overflow-hidden rounded-b-[3px] bg-card text-card-foreground shadow-2xl border border-border"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-primary" />
                            <span className="text-sm font-black uppercase tracking-wider text-foreground">Categories</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setCatOpen(false)}
                            aria-label="Close categories"
                            className="flex h-9 w-9 items-center justify-center rounded-[3px] bg-secondary text-foreground transition-colors hover:bg-accent"
                          >
                            <ChevronUp className="h-5 w-5" />
                          </button>
                        </div>
                        <div className="max-h-[60vh] overflow-y-auto p-2">
                          {CATEGORIES.map((c) => (
                            <Link
                              key={`${c.label}-${c.type}`}
                              to={categoryHref(c)}
                              onClick={() => setCatOpen(false)}
                              className="flex min-h-[52px] items-center justify-between rounded-[3px] px-4 py-3 text-[15px] font-semibold text-foreground/85 transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              <span>{c.label}</span>
                              <span className="ml-4 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                                {c.type === 2 ? "Series" : "Film"}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              {/* iBlix Beta search */}
              <button
                onClick={() => {
                  if (authLoading) return;
                  navigate(user ? "/search" : "/profile?view=signin");
                }}
                aria-label="iBlix beta search"
                className="flex flex-shrink-0 items-center gap-1.5 rounded-full border border-foreground/30 px-5 py-1.5 text-[15px] font-semibold text-foreground hover:bg-foreground/5"
              >
                <Search className="h-4 w-4" />
                iBlix Beta
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Mobile menu drawer */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="menu-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-[60] bg-black/60 md:hidden"
              aria-hidden="true"
            />
            <motion.aside
              key="menu-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
              className="fixed top-0 left-0 bottom-0 z-[70] w-[82%] max-w-xs md:hidden bg-background shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between h-14 px-4 border-b border-foreground/10">
                <img src={iblixLogo} alt="iBlix" className="h-8 w-auto" />
                <button
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="h-9 w-9 flex items-center justify-center text-foreground/90"
                >
                  <X className="h-[22px] w-[22px]" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-2 py-3">
                {MENU_SECTIONS.map((section) => (
                  <div key={section.title} className="mb-4">
                    {section.title && (
                      <p className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70">
                        {t(section.title)}
                      </p>
                    )}
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active = isMenuItemActive(item.to);
                      return (
                        <Link
                          key={item.label}
                          to={item.to}
                          onClick={() => setMenuOpen(false)}
                          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold transition-colors ${
                            active
                              ? "bg-foreground/10 text-foreground"
                              : "text-foreground/90 hover:bg-foreground/5"
                          }`}
                        >
                          <Icon className={`h-5 w-5 ${active ? "text-primary" : "text-foreground/70"}`} />
                          {t(item.label)}
                          {active && <span className="ml-auto h-2 w-2 rounded-full bg-primary" />}
                        </Link>
                      );
                    })}
                  </div>
                ))}

                                {/* Theme Toggle in hamburger menu */}
                <div className="mb-4">
                  <p className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70">
                    Theme
                  </p>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-[15px] font-semibold text-foreground/90 hover:bg-foreground/5 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {theme === "dark" ? (
                        <Moon className="h-5 w-5 text-primary" />
                      ) : (
                        <Sun className="h-5 w-5 text-amber-500" />
                      )}
                      <span>{theme === "dark" ? "Dark Theme" : "Light Theme"}</span>
                    </div>
                    <div
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
                        theme === "dark" ? "bg-primary" : "bg-neutral-300 dark:bg-neutral-700"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                          theme === "dark" ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </div>
                  </button>
                </div>

                {/* Categories */}
                <div className="mb-4">
                  <p className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70">
                    {t("menu.discover")}
                  </p>
                  <Link
                    to="/categories"
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold transition-colors ${
                      location.pathname === "/categories"
                        ? "bg-foreground/10 text-foreground"
                        : "text-foreground/90 hover:bg-foreground/5"
                    }`}
                  >
                    <Layers className={`h-5 w-5 ${location.pathname === "/categories" ? "text-primary" : "text-foreground/70"}`} />
                    {t("menu.categories")}
                    {location.pathname === "/categories" && <span className="ml-auto h-2 w-2 rounded-full bg-primary" />}
                  </Link>
                  <button
                    onClick={() => { setMenuOpen(false); navigate("/link"); }}
                    className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold text-foreground/90 hover:bg-foreground/5"
                  >
                    <Cast className="h-5 w-5 text-foreground/70" />
                    {t("me.syncTv")}
                  </button>
                </div>

                {canCheckAndroidUpdate && (
                  <div className="mb-4">
                    <p className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70">
                      {t("settings.section.app")}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCheckAndroidUpdate()}
                      disabled={checkingUpdate}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] font-semibold text-foreground/90 hover:bg-foreground/5 disabled:opacity-60"
                    >
                      {checkingUpdate
                        ? <Loader2 className="h-5 w-5 animate-spin text-foreground/70" />
                        : <Download className="h-5 w-5 text-foreground/70" />}
                      {t("settings.checkUpdates")}
                    </button>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      {updateManifest && (
        <UpdateDialog
          forceOpen
          initialManifest={updateManifest}
          onClose={() => setUpdateManifest(undefined)}
        />
      )}
    </>
  );
};


export default Navbar;

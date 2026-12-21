import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import {
  Bell,
  Check,
  Download,
  Gamepad2,
  Megaphone,
  Popcorn,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";
import { encodeDetail, type PlexItem, usePlexTrending } from "@/hooks/use-plexhd";
import { plexhd } from "@/services/plexhd";
import { isSafeForHomepage } from "@/lib/homepage-content";
import { useUpcoming, useUpcomingTV } from "@/hooks/use-tmdb";
import { backdropUrl, posterUrl, searchMulti, type Movie } from "@/lib/tmdb";
import { hasSpotlightArtwork } from "@/lib/spotlight-content";
import {
  readNewHotReminders,
  reminderNotificationDate,
  reminderNotificationId,
  writeNewHotReminders,
  type NewHotReminder,
} from "@/lib/new-hot-reminders";
import { Skeleton } from "@/components/ui/skeleton";

type NewHotTab = "coming-soon" | "watching" | "games";
type UpcomingTitle = Movie & {
  mediaType: "movie" | "tv";
  releaseDate: string;
  displayTitle: string;
};

const TABS: Array<{ id: NewHotTab; label: string; Icon: typeof Popcorn }> = [
  { id: "coming-soon", label: "Coming Soon", Icon: Popcorn },
  { id: "watching", label: "Everyone's Watching", Icon: Megaphone },
  { id: "games", label: "Games", Icon: Gamepad2 },
];

const localDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatReleaseDate = (date: string) => {
  const parsed = reminderNotificationDate(date);
  if (!parsed) return "Release date to be announced";
  return `Coming on ${parsed.toLocaleDateString(undefined, { month: "long", day: "numeric" })}`;
};

const readInlineDescription = (item: PlexItem): string => {
  const extra = item as PlexItem & { overview?: string; summary?: string; synopsis?: string };
  return (
    item.description?.trim() ||
    extra.overview?.trim() ||
    extra.summary?.trim() ||
    extra.synopsis?.trim() ||
    ""
  );
};

const normalizeTitle = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const fetchSpotlightDescription = async (item: PlexItem): Promise<string> => {
  // 1. Primary source: PlexHD details (cached for 24h via cachedCall)
  if (item.subjectId) {
    try {
      const details = await plexhd.details(item.subjectId);
      const desc = details?.subject?.description?.trim();
      if (desc) return desc;
    } catch {
      // Fall through to TMDB lookup.
    }
  }

  // 2. Fallback: TMDB overview matched by title & media type
  const query = item.title?.trim();
  if (!query) return "";
  try {
    const res = await searchMulti(query);
    const wantedMedia = item.type === 2 ? "tv" : "movie";
    const normQuery = normalizeTitle(query);
    const candidates = (res.results ?? []).filter((r) => !!r.overview?.trim());
    const exactMatch = candidates.find(
      (r) =>
        r.media_type === wantedMedia &&
        normalizeTitle(r.title || r.name || "") === normQuery,
    );
    const typeMatch = candidates.find((r) => r.media_type === wantedMedia);
    const best = exactMatch || typeMatch || candidates[0];
    return best?.overview?.trim() || "";
  } catch {
    return "";
  }
};

const SpotlightTrendingItem = ({ item, onOpen }: { item: PlexItem; onOpen: () => void }) => {
  const cardRef = useRef<HTMLButtonElement>(null);
  const inlineDescription = readInlineDescription(item);
  const [inView, setInView] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    if (inlineDescription || inView) return;
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inlineDescription, inView]);

  const descriptionQuery = useQuery({
    queryKey: ["spotlight-description", item.subjectId || item.detailPath, item.title],
    queryFn: () => fetchSpotlightDescription(item),
    enabled: !inlineDescription && inView,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 0,
  });

  const description = inlineDescription || descriptionQuery.data || "";
  const isResolving = !inlineDescription && (!inView || descriptionQuery.isLoading);
  const kindLabel = item.type === 2 ? "series" : "film";
  const genreFallback = item.genre?.trim()
    ? `${item.genre.trim()} ${kindLabel}. Tap to watch or view full details.`
    : `Trending ${kindLabel} on iBlix. Tap to watch or view full details.`;

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onOpen}
      aria-label={`Open ${item.title}`}
      className="flex w-full items-start gap-4 rounded-[6px] border border-white/10 bg-[#181818] p-3 text-left transition-colors hover:bg-[#242424] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <img
        src={item.imageUrl || "/placeholder.svg"}
        alt=""
        loading="lazy"
        className="h-24 w-32 shrink-0 rounded-[4px] bg-zinc-800 object-cover"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-white">{item.title}</span>
        <span className="mt-1 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
          {item.type === 2 ? "Series" : "Film"}
          {item.releaseDate ? ` · ${item.releaseDate.slice(0, 4)}` : ""}
        </span>
        {description ? (
          <span className="mt-2 line-clamp-4 block text-sm leading-relaxed text-zinc-300">
            {description}
          </span>
        ) : isResolving ? (
          <span className="mt-2 block space-y-1.5" aria-hidden="true">
            <Skeleton className="h-3.5 w-full bg-zinc-800" />
            <Skeleton className="h-3.5 w-4/5 bg-zinc-800" />
          </span>
        ) : (
          <span className="mt-2 line-clamp-2 block text-sm leading-relaxed text-zinc-400">
            {genreFallback}
          </span>
        )}
      </span>
    </button>
  );
};

const UpcomingCard = ({
  item,
  reminder,
  remindersReady,
  onToggleReminder,
  onMissingArtwork,
}: {
  item: UpcomingTitle;
  reminder: boolean;
  remindersReady: boolean;
  onToggleReminder: (item: UpcomingTitle) => void;
  onMissingArtwork: (key: string) => void;
}) => {
  const title = item.displayTitle;
  const art = item.backdrop_path ? backdropUrl(item.backdrop_path) : posterUrl(item.poster_path);
  const posterFallback = posterUrl(item.poster_path);
  const key = `${item.mediaType}:${item.id}`;
  const [imageSource, setImageSource] = useState(art);

  return (
    <article className="overflow-hidden rounded-[6px] border border-white/10 bg-[#181818]">
      <div className="relative aspect-[16/9] bg-zinc-900">
        <img
          src={imageSource}
          alt={title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => {
            if (item.poster_path && imageSource !== posterFallback) setImageSource(posterFallback);
            else onMissingArtwork(key);
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
        <span className="absolute right-3 top-3 rounded bg-black/90 px-2.5 py-1 text-xs font-bold text-white">
          {item.mediaType === "tv" ? "TV" : "MOVIE"}
        </span>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div>
          <h2 className="font-serif text-lg font-bold uppercase leading-tight tracking-wide text-white sm:text-xl">
            {title}
          </h2>
          <p className="mt-1 text-base font-medium text-zinc-400">
            {formatReleaseDate(item.releaseDate)}
          </p>
        </div>

        {item.overview && (
          <p className="text-[15px] leading-[1.4] text-zinc-200 sm:text-base">
            {item.overview}
          </p>
        )}

        <button
          type="button"
          disabled={!remindersReady}
          onClick={() => onToggleReminder(item)}
          aria-pressed={reminder}
          className={`inline-flex min-h-11 items-center justify-center gap-2.5 rounded-[4px] px-5 py-2.5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            reminder
              ? "bg-zinc-200 text-black hover:bg-white"
              : "bg-white text-black hover:bg-zinc-200"
          }`}
          data-reminder-key={key}
        >
          {reminder ? <Check className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
          {reminder ? "Reminder Set" : "Remind Me"}
        </button>
      </div>
    </article>
  );
};

const NewHot = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<NewHotTab>("coming-soon");
  const [reminders, setReminders] = useState<NewHotReminder[]>([]);
  const [remindersReady, setRemindersReady] = useState(false);
  const [reminderError, setReminderError] = useState("");
  const [unavailableArtwork, setUnavailableArtwork] = useState<Set<string>>(() => new Set());
  const upcomingMovies = useUpcoming("1");
  const upcomingTV = useUpcomingTV("1");
  const trending = usePlexTrending(activeTab === "watching");

  useEffect(() => {
    try {
      setReminders(readNewHotReminders());
      setRemindersReady(true);
    } catch (error) {
      setReminderError(error instanceof Error ? error.message : "Could not load saved reminders.");
    }
  }, []);

  const upcomingItems = useMemo(() => {
    const today = localDateString(new Date());
    const movies: UpcomingTitle[] = (upcomingMovies.data?.results ?? [])
      .filter((item) => !!item.release_date && item.release_date >= today && hasSpotlightArtwork(item))
      .map((item) => ({
        ...item,
        mediaType: "movie",
        releaseDate: item.release_date!,
        displayTitle: item.title || item.name || "Untitled movie",
      }));
    const series: UpcomingTitle[] = (upcomingTV.data?.results ?? [])
      .filter((item) => !!item.first_air_date && item.first_air_date >= today && hasSpotlightArtwork(item))
      .map((item) => ({
        ...item,
        mediaType: "tv",
        releaseDate: item.first_air_date!,
        displayTitle: item.name || item.title || "Untitled series",
      }));
    return [...movies, ...series].sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
  }, [upcomingMovies.data, upcomingTV.data]);

  const toggleReminder = async (item: UpcomingTitle) => {
    const key = `${item.mediaType}:${item.id}`;
    const existing = reminders.some((reminder) => reminder.key === key);
    const next = existing
      ? reminders.filter((reminder) => reminder.key !== key)
      : [...reminders, { key, title: item.displayTitle, releaseDate: item.releaseDate }];
    const notificationId = reminderNotificationId(key);

    try {
      writeNewHotReminders(next);

      if (Capacitor.isNativePlatform()) {
        if (existing) {
          await LocalNotifications.cancel({ notifications: [{ id: notificationId }] });
        } else {
          let permission = await LocalNotifications.checkPermissions();
          if (permission.display !== "granted") {
            permission = await LocalNotifications.requestPermissions();
          }

          const at = reminderNotificationDate(item.releaseDate);
          if (permission.display === "granted" && at && at.getTime() > Date.now()) {
            await LocalNotifications.schedule({
              notifications: [{
                id: notificationId,
                title: "Coming to iBlix",
                body: `${item.displayTitle} is expected to arrive today.`,
                schedule: { at },
                smallIcon: "ic_launcher",
              }],
            });
          }

          if (permission.display !== "granted") {
            writeNewHotReminders(reminders);
            toast.error("Notifications are disabled. Enable them to set a release reminder.");
            return;
          }
        }
      }

      setReminders(next);
      toast.success(existing ? "Release reminder removed." : "Release reminder set.");
    } catch (error) {
      try {
        writeNewHotReminders(reminders);
      } catch {
        setReminderError("Reminder storage is unavailable. Your notification may not match the saved reminder.");
      }
      toast.error(error instanceof Error ? error.message : "Could not update the reminder.");
    }
  };

  const openProtectedRoute = (path: string) => {
    navigate(user ? path : "/profile?view=signin");
  };

  const hasUpcomingError = upcomingMovies.isError && upcomingTV.isError;
  const upcomingLoading = upcomingMovies.isLoading || upcomingTV.isLoading;
  const hasPartialUpcomingError = upcomingMovies.isError || upcomingTV.isError;
  const displayableUpcomingItems = upcomingItems.filter(
    (item) => !unavailableArtwork.has(`${item.mediaType}:${item.id}`),
  );
  const trendingItems = (trending.data ?? []).filter(isSafeForHomepage);

  return (
    <div className="dark min-h-screen bg-[#141414] pb-28 text-white">
      <header className="sticky top-0 z-30 bg-[#141414]/95 px-4 pb-3 pt-[calc(var(--safe-top)+0.75rem)] sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <h1 className="flex-1 text-[25px] font-extrabold tracking-tight sm:text-3xl">The Spotlight</h1>
          <button
            type="button"
            onClick={() => openProtectedRoute("/downloads")}
            aria-label="Downloads"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10"
          >
            <Download className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => openProtectedRoute("/catalog-search")}
            aria-label="Search"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10"
          >
            <Search className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => openProtectedRoute("/notifications")}
            aria-label="Notifications"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10"
          >
            <Bell className="h-6 w-6" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Spotlight categories"
          className="mx-auto mt-4 flex max-w-3xl gap-2.5 overflow-x-auto scrollbar-hide"
        >
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`new-hot-tab-${id}`}
              aria-selected={activeTab === id}
              aria-controls={`new-hot-panel-${id}`}
              onClick={() => setActiveTab(id)}
              className={`inline-flex h-[42px] shrink-0 items-center justify-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors sm:px-5 ${
                activeTab === id
                  ? "border-white bg-white text-black"
                  : "border-white/25 bg-[#181818] text-white hover:border-white/50"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {label}
            </button>
          ))}
        </div>
      </header>

      <main
        id={`new-hot-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`new-hot-tab-${activeTab}`}
        className="mx-auto max-w-3xl space-y-6 px-4 pt-3 sm:px-6 sm:pt-5"
      >
        {activeTab === "coming-soon" && (
          <section aria-label="Upcoming movies and series" className="space-y-6">
            {reminderError && (
              <p role="alert" className="rounded-lg border border-red-500/40 bg-red-950/50 p-3 text-sm text-red-100">
                {reminderError}
              </p>
            )}
            {hasUpcomingError ? (
              <div role="alert" className="rounded-[6px] border border-white/10 bg-[#181818] p-6 text-center">
                <p className="font-semibold">Upcoming titles couldn&apos;t load.</p>
                <p className="mt-1 text-sm text-zinc-400">Check your connection and try again.</p>
              </div>
            ) : upcomingLoading ? (
              Array.from({ length: 2 }).map((_, index) => (
                <div key={index} className="overflow-hidden rounded-[6px] border border-white/10">
                  <Skeleton className="aspect-[16/9] w-full rounded-none bg-[#242424]" />
                  <div className="space-y-3 bg-[#181818] p-5">
                    <Skeleton className="h-5 w-2/3 bg-zinc-800" />
                    <Skeleton className="h-4 w-1/3 bg-zinc-800" />
                    <Skeleton className="h-14 w-full bg-zinc-800" />
                    <Skeleton className="h-12 w-40 bg-zinc-800" />
                  </div>
                </div>
              ))
            ) : displayableUpcomingItems.length === 0 ? (
              <div className="rounded-[6px] border border-white/10 bg-[#181818] p-6 text-center">
                <Popcorn className="mx-auto h-8 w-8 text-zinc-400" />
                <p className="mt-3 font-semibold">No upcoming releases to show yet.</p>
                <p className="mt-1 text-sm text-zinc-400">Check back soon for newly announced titles.</p>
              </div>
            ) : (
              <>
                {hasPartialUpcomingError && (
                  <p role="status" className="text-sm text-zinc-400">
                    Some upcoming titles could not be loaded.
                  </p>
                )}
                {displayableUpcomingItems.map((item) => {
                  const key = `${item.mediaType}:${item.id}`;
                  return (
                    <UpcomingCard
                      key={key}
                      item={item}
                      reminder={reminders.some((reminder) => reminder.key === key)}
                      remindersReady={remindersReady}
                      onToggleReminder={toggleReminder}
                      onMissingArtwork={(missingKey) =>
                        setUnavailableArtwork((current) => new Set(current).add(missingKey))
                      }
                    />
                  );
                })}
              </>
            )}
          </section>
        )}

        {activeTab === "watching" && (
          <section aria-label="Trending titles" className="space-y-3">
            {trending.isError ? (
              <div role="alert" className="rounded-[6px] border border-white/10 bg-[#181818] p-6 text-center">
                <p className="font-semibold">Trending titles couldn&apos;t load.</p>
                <p className="mt-1 text-sm text-zinc-400">Check your connection and try again.</p>
              </div>
            ) : trending.isLoading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="flex gap-4 rounded-[6px] border border-white/10 bg-[#181818] p-3">
                  <Skeleton className="h-24 w-32 shrink-0 rounded-[4px] bg-zinc-800" />
                  <div className="flex flex-1 flex-col gap-3 py-1">
                    <Skeleton className="h-5 w-2/3 bg-zinc-800" />
                    <Skeleton className="h-12 w-full bg-zinc-800" />
                  </div>
                </div>
              ))
            ) : trendingItems.length === 0 ? (
              <p className="rounded-[6px] border border-white/10 bg-[#181818] p-6 text-center text-zinc-300">
                No trending titles are available right now.
              </p>
            ) : (
              trendingItems.map((item) => (
                <SpotlightTrendingItem
                  key={item.detailPath}
                  item={item}
                  onOpen={() => {
                    if (!user) {
                      navigate("/profile?view=signin");
                      return;
                    }
                    const mediaType = item.type === 2 ? "tv" : "movie";
                    navigate(`/p/watch/${mediaType}/${encodeDetail(item.detailPath)}`, { state: { item } });
                  }}
                />
              ))
            )}
          </section>
        )}

        {activeTab === "games" && (
          <section className="flex min-h-[50vh] flex-col items-center justify-center rounded-[6px] border border-white/10 bg-[#181818] px-6 py-12 text-center">
            <Gamepad2 className="h-12 w-12 text-zinc-400" />
            <h2 className="mt-4 text-xl font-bold">Games are coming soon</h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-400">
              We&apos;re working on bringing games to iBlix. In the meantime, discover what&apos;s coming next.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab("coming-soon")}
              className="mt-5 rounded-[4px] bg-[#E50914] px-5 py-2.5 font-bold text-white hover:bg-[#c80812]"
            >
              Explore upcoming titles
            </button>
          </section>
        )}

        {(upcomingMovies.isFetching || upcomingTV.isFetching) && (
          <p role="status" className="sr-only">
            Loading upcoming titles
          </p>
        )}
      </main>
      <BottomNav />
    </div>
  );
};

export default NewHot;

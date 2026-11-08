import { useState, useEffect, useRef } from "react";
import { Navigate, useSearchParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon, X, Star, Crown, Lock } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import { AnimatedPlexCard } from "@/components/PlexCard";
import { Skeleton } from "@/components/ui/skeleton";
import { plexhd, type PlexHDSearchItem } from "@/services/plexhd";
import { encodeDetail } from "@/hooks/use-plexhd";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";

interface AiResponse {
  answer: string;
  topMatches: string[];
  groups: { name: string; titles: string[] }[];
  premium?: boolean;
  remaining?: number | null;
  limit?: number;
}

/** Thrown when the caller must sign in or upgrade to keep searching. */
class GateError extends Error {
  constructor(public kind: "auth" | "quota", public limit = 2) {
    super(kind);
  }
}

interface ResolvedGroup {
  name: string;
  items: PlexHDSearchItem[];
}


const SUGGESTIONS = [
  "based on a true story",
  "mind-bending sci-fi",
  "feel-good comedies",
  "edge-of-your-seat thrillers",
  "true crime documentaries",
];

/** Resolve an AI-suggested title to a real catalogue item. */
const resolveTitle = async (title: string): Promise<PlexHDSearchItem | null> => {
  try {
    const res = await plexhd.search(title);
    const items = (res?.items ?? []).filter((i) => i.type === 1 || i.type === 2);
    if (!items.length) return null;
    const lower = title.toLowerCase();
    return items.find((i) => i.title?.toLowerCase() === lower) ?? items[0];
  } catch {
    return null;
  }
};

const dedupe = (items: (PlexHDSearchItem | null)[], seen: Set<string>) => {
  const out: PlexHDSearchItem[] = [];
  for (const it of items) {
    if (!it || seen.has(it.detailPath)) continue;
    seen.add(it.detailPath);
    out.push(it);
  }
  return out;
};

const Search = () => {
  const { t } = useLanguage();

  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [input, setInput] = useState("");
  const [query, setQuery] = useState(initialQuery);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query) setSearchParams({ q: query }, { replace: true });
  }, [query, setSearchParams]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["ai-search", query],
    enabled: !!user && !authLoading && query.trim().length >= 2,
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: async (): Promise<{ answer: string; top: PlexHDSearchItem[]; groups: ResolvedGroup[]; remaining: number | null }> => {
      let ai: AiResponse | null = null;
      const { data: res, error: fnError } = await supabase.functions.invoke<AiResponse>("ai-search", {
        body: { query },
      });

      if (fnError) {
        // Read the gate reason off the raw response when available.
        let body: { error?: string; limit?: number } = {};
        try {
          const ctx = (fnError as { context?: Response }).context;
          if (ctx && typeof ctx.json === "function") body = await ctx.clone().json();
        } catch { /* ignore */ }
        if (body.error === "quota_exceeded") throw new GateError("quota", body.limit ?? 3);
        if (body.error === "auth_required") throw new GateError("auth", body.limit ?? 3);
      } else if (res?.topMatches?.length) {
        ai = res;
      }

      const seen = new Set<string>();

      if (!ai) {
        // Fallback: plain catalogue search
        const plain = await plexhd.search(query);
        const items = (plain?.items ?? []).filter((i) => i.type === 1 || i.type === 2);
        return { answer: "", top: dedupe(items.slice(0, 10), seen), groups: [], remaining: null };
      }

      const top = dedupe(await Promise.all(ai.topMatches.map(resolveTitle)), seen);
      const groups: ResolvedGroup[] = [];
      for (const g of ai.groups) {
        const items = dedupe(await Promise.all(g.titles.map(resolveTitle)), seen);
        if (items.length) groups.push({ name: g.name, items });
      }
      return { answer: ai.answer, top, groups, remaining: ai.premium ? null : ai.remaining ?? null };
    },
  });

  const gate = error instanceof GateError ? error : null;


  const submit = (value: string) => {
    const v = value.trim();
    if (v.length < 2) return;
    if (!user) {
      navigate("/profile?view=signin");
      return;
    }
    setQuery(v);
    setInput("");
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const hasQuery = query.trim().length >= 2;

  if (!authLoading && !user) return <Navigate to="/profile?view=signin" replace />;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[45vh] bg-[radial-gradient(120%_70%_at_50%_0%,hsl(var(--primary)/0.28),transparent_70%)]" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-center px-4 pt-[calc(env(safe-area-inset-top)+14px)] pb-3">
        <div className="flex flex-col items-center gap-1">
          <span className="rounded-[3px] border border-border px-1.5 py-[1px] text-[9px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
            Beta
          </span>
          <h1 className="text-[22px] font-bold leading-none">{t("search.title")}</h1>
        </div>
        <button
          onClick={() => navigate(-1)}
          aria-label="Close search"
          className="absolute right-4 top-[calc(env(safe-area-inset-top)+16px)] rounded-full p-1.5 text-foreground hover:bg-secondary"
        >
          <X className="h-6 w-6" />
        </button>
      </header>

      <div ref={scrollRef} className="relative z-10 pb-40">
        {hasQuery && (
          <div className="flex justify-end px-4 pt-2">
            <div className="max-w-[80%] rounded-[18px] bg-primary/10 border border-primary/25 px-4 py-2.5 text-[15px] text-primary font-bold">
              {query}
            </div>
          </div>
        )}

        {isLoading && (
          <div className="px-4 pt-6">
            <div className="mb-6 space-y-2">
              <Skeleton className="h-4 w-full bg-white/10" />
              <Skeleton className="h-4 w-2/3 bg-white/10" />
            </div>
            <Skeleton className="mb-3 h-5 w-32 bg-white/10" />
            <div className="flex gap-3 overflow-hidden">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-[260px] w-[75vw] max-w-[290px] flex-shrink-0 rounded-[3px] bg-white/10" />
              ))}
            </div>
          </div>
        )}

        {gate && (
          <div className="px-4 pt-10">
            <div className="mx-auto max-w-md overflow-hidden rounded-[3px] border border-border bg-card">
              <div className="h-1.5 w-full bg-primary" />
              <div className="p-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary">
                  {gate.kind === "quota" ? <Crown className="h-7 w-7 text-white" /> : <Lock className="h-7 w-7 text-white" />}
                </div>
                <h2 className="mb-2 text-xl font-black text-foreground">
                  {gate.kind === "quota" ? "You've used your free searches" : "Sign in to use iBlix Beta"}
                </h2>
                <p className="mb-5 text-[14px] leading-relaxed text-muted-foreground">
                  {gate.kind === "quota"
                    ? `Free members get ${gate.limit} iBlix Beta searches each month. Go Premium for unlimited AI search, ad-free 1080p and downloads.`
                    : "Create a free account to try iBlix Beta search, or go Premium for unlimited searches."}
                </p>
                <button
                  onClick={() => navigate(gate.kind === "quota" ? "/premium" : "/profile?mode=signin")}
                  className="h-11 w-full rounded-[3px] bg-primary text-[15px] font-bold text-white active:opacity-90"
                >
                  {gate.kind === "quota" ? "Upgrade to Premium" : "Sign in"}
                </button>
              </div>
            </div>
          </div>
        )}

        {!isLoading && hasQuery && data && (
          <div className="pt-5">
            {data.answer && (
              <p className="px-4 text-[15px] leading-relaxed text-foreground">{data.answer}</p>
            )}

            {data.remaining !== null && (
              <p className="px-4 pt-3 text-[12px] text-muted-foreground">
                {data.remaining} of 2 free searches left this month ·{" "}
                <button onClick={() => navigate("/premium")} className="font-bold text-primary">
                  Go Premium
                </button>
              </p>
            )}

            {data.top.length > 0 && (
              <section className="mt-6">
                <h2 className="mb-3 px-4 text-[17px] font-bold">{t("search.topMatches")}</h2>
                <div className="flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {data.top.map((item) => (
                    <TopMatchCard key={item.detailPath} item={item} />
                  ))}
                </div>
              </section>
            )}

            {data.groups.map((g) => (
              <section key={g.name} className="mt-7">
                <h2 className="mb-3 px-4 text-[17px] font-bold">{g.name}</h2>
                <div className="flex gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {g.items.map((item, i) => (
                    <AnimatedPlexCard key={item.detailPath} item={item} index={i} showMeta />
                  ))}
                </div>
              </section>
            ))}

            {data.top.length === 0 && data.groups.length === 0 && (
              <p className="px-4 pt-10 text-center text-muted-foreground">
                Nothing matched that search. Try describing it differently.
              </p>
            )}
          </div>
        )}


        {!hasQuery && (
          <div className="px-4 pt-10">
            <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-secondary border border-border">
              <SearchIcon className="h-7 w-7 text-foreground" />
            </div>
            <p className="mb-6 text-center text-[15px] text-muted-foreground">
              Describe what you're in the mood for &mdash; a vibe, a theme, or a story.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => submit(s)}
                  className="rounded-[3px] border border-border bg-secondary px-3.5 py-2 text-[13px] text-foreground hover:bg-accent"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {isError && !gate && (
          <p className="px-4 pt-8 text-center text-sm text-muted-foreground">
            {t("search.unavailable")}
          </p>
        )}
      </div>

      {/* Bottom prompt bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-background border-t border-border px-4 pt-6" style={{ paddingBottom: "calc(var(--safe-bottom) + 110px)" }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
          className="relative"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={hasQuery ? t("search.placeholderMore") : t("search.placeholder")}
            className="h-[52px] w-full rounded-full border border-border bg-card pl-5 pr-14 text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary shadow-sm"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-white"
          >
            <SearchIcon className="h-[18px] w-[18px]" />
          </button>
        </form>
        <p className="pt-2 text-center text-[10px] text-muted-foreground">
          This feature is still in Beta and may make mistakes.
        </p>
      </div>

      <BottomNav />
    </div>
  );
};

const TopMatchCard = ({ item }: { item: PlexHDSearchItem }) => {
  const navigate = useNavigate();
  const isTV = item.type === 2;
  const year = (item.releaseDate || "").slice(0, 4);
  const rating = item.imdbRatingValue && Number(item.imdbRatingValue) > 0 ? Number(item.imdbRatingValue).toFixed(1) : null;
  const to = isTV ? `/p/tv/${encodeDetail(item.detailPath)}` : `/p/movie/${encodeDetail(item.detailPath)}`;
  const raw = Number(item.duration);
  // API returns minutes for some titles and seconds for others.
  const mins = !isNaN(raw) && raw > 600 ? Math.round(raw / 60) : raw;
  const runtime =
    !isNaN(mins) && mins > 0
      ? mins >= 60
        ? `${Math.floor(mins / 60)}h ${mins % 60}m`
        : `${mins}m`
      : null;

  return (
    <button
      onClick={() => navigate(to, { state: { item } })}
      className="w-[76vw] max-w-[290px] flex-shrink-0 overflow-hidden rounded-[10px] bg-card border border-border text-left shadow-sm"
    >
      <div className="relative aspect-[16/10] w-full bg-neutral-800">
        {item.imageUrl && (
          <img src={item.imageUrl} alt={item.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-transparent" />
        <h3 className="absolute inset-x-3 bottom-2 text-[20px] font-extrabold uppercase leading-[1.05] text-white drop-shadow">
          {item.title}
        </h3>
      </div>
      <div className="space-y-1.5 p-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted-foreground">
          {year && <span>{year}</span>}
          {rating && (
            <span className="flex items-center gap-1">
              <Star className="h-3 w-3 fill-primary text-primary" />
              {rating}
            </span>
          )}
          <span className="rounded-[3px] border border-border px-1 text-[10px] uppercase text-muted-foreground">{isTV ? "Series" : "Film"}</span>
          {runtime && <span>{runtime}</span>}
        </div>
        {item.description && (
          <p className="line-clamp-3 text-[13px] leading-snug text-foreground/90">{item.description}</p>
        )}
      </div>
    </button>
  );
};

export default Search;

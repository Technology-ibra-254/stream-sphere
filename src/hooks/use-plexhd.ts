import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { plexhd, type PlexHDSearchItem, type PlexHDPager } from "@/services/plexhd";
import {
  dedupePages,
  itemKey,
  CATALOG_STALE_MS,
  CATALOG_GC_MS,
  isUnvisitedPageParam,
  type ProviderCursor,
} from "@/lib/plex-paging";

/**
 * PlexHD-native listing hooks. Every item returned by these endpoints has a
 * playable source, so there is no title-matching involved anywhere downstream.
 */

export type PlexItem = PlexHDSearchItem;

const stale = CATALOG_STALE_MS;

const fetchFilteredCatalog = async (
  type: 1 | 2,
  genre?: string,
  country?: string,
  page: number | string = 1,
) => {
  try {
    const result = await plexhd.filter({
      type,
      ...(genre && genre !== "__all__" ? { genre } : {}),
      ...(country ? { country } : {}),
      page,
    });
    if (result.items?.length) return result;
  } catch {
    // Search remains available when the upstream filter endpoint is unhealthy.
  }

  const keyword = genre && genre !== "__all__"
    ? genre
    : country || (type === 1 ? "movie" : "series");
  const result = await plexhd.search(keyword, Number(page) || 1);
  const typedItems = (result.items ?? []).filter((item) => item.type === type);
  return {
    ...result,
    items: country
      ? typedItems.filter((item) => item.countryName?.toLowerCase().includes(country.toLowerCase()))
      : typedItems,
  };
};


export const usePlexDetails = (subjectId: string | undefined) =>
  useQuery({
    queryKey: ["plex-details", subjectId],
    queryFn: async () => plexhd.details(subjectId!),
    staleTime: stale,
    enabled: !!subjectId,
    retry: false,
  });

export const usePlexHome = (enabled = true) =>
  useQuery({
    queryKey: ["plex-home"],
    queryFn: async () => (await plexhd.home()).data ?? [],
    staleTime: stale,
    enabled,
  });

export const usePlexTrending = (enabled = true) =>
  useQuery({
    queryKey: ["plex-trending"],
    queryFn: async () => (await plexhd.trending()).response ?? [],
    staleTime: stale,
    enabled,
  });

export const usePlexRanking = (kind: "movie" | "tv" | "all" = "all", enabled = true) =>
  useQuery({
    queryKey: ["plex-ranking", kind],
    queryFn: async () => {
      const list = (await plexhd.rankingList()).response ?? [];
      const filtered = kind === "movie"
        ? list.filter((i) => i.type === 1)
        : kind === "tv"
          ? list.filter((i) => i.type === 2)
          : list;
      if (filtered.length || kind === "all") return filtered;

      const fallback = await plexhd.search(kind === "tv" ? "series" : "movie");
      return (fallback.items ?? []).filter((item) => item.type === (kind === "tv" ? 2 : 1));
    },
    staleTime: stale,
    enabled,
  });

export const usePlexByGenre = (
  type: 1 | 2,
  genre: string,
  page: number | string = 1,
) =>
  useQuery({
    queryKey: ["plex-genre", type, genre, page],
    queryFn: async () => (await fetchFilteredCatalog(type, genre, undefined, page)).items ?? [],
    staleTime: stale,
    enabled: !!genre,
  });

export const usePlexByCountry = (
  type: 1 | 2,
  country: string,
  page: number | string = 1,
) =>
  useQuery({
    queryKey: ["plex-country", type, country, page],
    queryFn: async () => (await fetchFilteredCatalog(type, undefined, country, page)).items ?? [],
    staleTime: stale,
    enabled: !!country,
  });

/**
 * Next-page cursor for the `filter` endpoint. Guards against upstream pagers
 * that echo the current page (which would replay the same items) or claim more
 * pages while returning nothing (which would stall the feed).
 */
const nextFilterPage = (
  last: { items?: PlexHDSearchItem[]; pager?: PlexHDPager },
  allPageParams: Array<number | string>,
): number | string | undefined => {
  if (!last?.pager?.hasMore) return undefined;
  if (!last.items?.length) return undefined;
  const lastParam = allPageParams[allPageParams.length - 1];
  const next = last.pager.nextPage ?? Number(lastParam) + 1;
  if (!isUnvisitedPageParam(next, allPageParams)) return undefined;
  return next;
};

/** Infinite (endless-scroll) version of the genre filter. "__all__" = no genre. */

export const usePlexByGenreInfinite = (type: 1 | 2, genre: string, enabled = true) =>
  useInfiniteQuery({
    queryKey: ["plex-genre-inf", type, genre],
    initialPageParam: 1 as number | string,
    queryFn: async ({ pageParam }) =>
      fetchFilteredCatalog(type, genre, undefined, pageParam ?? 1),
    getNextPageParam: (
      last: { items: PlexHDSearchItem[]; pager?: PlexHDPager },
      _all,
      _lastParam,
      allPageParams,
    ) => nextFilterPage(last, allPageParams),
    // Flatten + dedupe once, inside the cache, so every consumer sees the same
    // stable, repeat-free list.
    select: (data) => ({ ...data, items: dedupePages(data.pages) }),
    retry: false,
    staleTime: stale,
    gcTime: CATALOG_GC_MS,
    enabled: !!genre && enabled,
  });


/** Infinite (endless-scroll) version of the country filter. */
export const usePlexByCountryInfinite = (type: 1 | 2, country: string, enabled = true) =>
  useInfiniteQuery({
    queryKey: ["plex-country-inf", type, country],
    initialPageParam: 1 as number | string,
    queryFn: async ({ pageParam }) =>
      fetchFilteredCatalog(type, undefined, country, pageParam ?? 1),
    getNextPageParam: (
      last: { items: PlexHDSearchItem[]; pager?: PlexHDPager },
      _all,
      _lastParam,
      allPageParams,
    ) => nextFilterPage(last, allPageParams),
    select: (data) => ({ ...data, items: dedupePages(data.pages) }),
    retry: 1,
    staleTime: stale,
    gcTime: CATALOG_GC_MS,
    enabled: !!country && enabled,
  });


/** Encode PlexHD detailPath so it survives URL routing safely. */
export const encodeDetail = (s: string) => encodeURIComponent(s);
export const decodeDetail = (s: string) => decodeURIComponent(s);

/** Stable numeric id derived from detailPath — used for watchlist keying. */
export const detailPathToId = (detailPath: string): number => {
  let h = 5381;
  for (let i = 0; i < detailPath.length; i++) {
    h = ((h << 5) + h + detailPath.charCodeAt(i)) | 0;
  }
  // Positive int in the safe range.
  return Math.abs(h) + 1_000_000_000;
};

/**
 * Provider/network listing. PlexHD has no network filter, so we resolve a
 * curated set of signature titles for the network through search and keep the
 * best match for each — every returned item is therefore playable.
 */
export const usePlexProvider = (titles: string[] | undefined, key: string, enabled = true) =>
  useQuery({
    queryKey: ["plex-provider", key],
    queryFn: async () => {
      const results = await Promise.all(
        (titles ?? []).map(async (t) => {
          try {
            const r = await plexhd.search(t);
            return r.items?.[0] ?? null;
          } catch {
            return null;
          }
        }),
      );
      const seen = new Set<string>();
      return results.filter((i): i is PlexHDSearchItem => {
        if (!i || seen.has(i.detailPath)) return false;
        seen.add(i.detailPath);
        return true;
      });
    },
    staleTime: stale,
    enabled: enabled && !!titles?.length,
  });

/**
 * Endless network/brand feed assembled from paged searches over the network's
 * signature catalogue.
 *
 * The cursor carries the page number *and* the subset of source titles that
 * still have results upstream. Exhausted titles are dropped from later pages,
 * so we never re-request their first page (repeats) and never stop the whole
 * feed just because one title ran out (skips).
 */
export const usePlexProviderInfinite = (titles: string[] | undefined, key: string) =>
  useInfiniteQuery({
    queryKey: ["plex-provider-inf", key],
    initialPageParam: { page: 1, titles: titles ?? [] } as ProviderCursor,
    queryFn: async ({ pageParam }) => {
      const sources = pageParam.titles.length ? pageParam.titles : (titles ?? []);
      const responses = await Promise.all(
        sources.map((title) =>
          plexhd
            .search(title, pageParam.page)
            .then((r) => ({ title, items: r.items ?? [], hasMore: !!r.pager?.hasMore }))
            .catch(() => ({ title, items: [] as PlexHDSearchItem[], hasMore: false })),
        ),
      );

      // Interleave sources round-robin so the grid stays varied instead of
      // showing one title's whole catalogue before the next.
      const items: PlexHDSearchItem[] = [];
      const depth = Math.max(0, ...responses.map((r) => r.items.length));
      for (let i = 0; i < depth; i++) {
        for (const r of responses) {
          const it = r.items[i];
          if (it && itemKey(it)) items.push(it);
        }
      }

      return {
        items,
        page: pageParam.page,
        // Keep paging only the titles that actually returned a full-looking page.
        nextTitles: responses.filter((r) => r.hasMore && r.items.length > 0).map((r) => r.title),
      };
    },
    getNextPageParam: (last): ProviderCursor | undefined =>
      last.nextTitles.length ? { page: last.page + 1, titles: last.nextTitles } : undefined,
    select: (data) => ({ ...data, items: dedupePages(data.pages) }),
    staleTime: stale,
    gcTime: CATALOG_GC_MS,
    enabled: !!titles?.length,
  });

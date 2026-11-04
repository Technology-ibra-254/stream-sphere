import { useInfiniteQuery } from "@tanstack/react-query";
import { plexhd, type PlexHDPager, type PlexHDSearchItem } from "@/services/plexhd";
import { dedupePages, CATALOG_STALE_MS, CATALOG_GC_MS, isUnvisitedPageParam } from "@/lib/plex-paging";

/**
 * Infinite catalogue feed for the TV shell.
 *
 * Pages through the `filter` endpoint, which always returns typed, playable
 * results. Pages are flattened and deduped inside the cache so scrolling never
 * repeats a card, and the cursor guards against pagers that echo the current
 * page or promise more while returning nothing.
 */
export function useTvFilterInfinite(type: 1 | 2, genre?: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: ["tv-filter", type, genre ?? "all"],
    initialPageParam: 1 as number | string,
    queryFn: async ({ pageParam }) =>
      plexhd.filter({ type, ...(genre ? { genre } : {}), page: pageParam ?? 1 }),
    getNextPageParam: (
      last: { items: PlexHDSearchItem[]; pager?: PlexHDPager },
      _all,
      _lastParam,
      allPageParams,
    ) => {
      if (!last?.pager?.hasMore || !last.items?.length) return undefined;
      const lastParam = allPageParams[allPageParams.length - 1];
      const next = last.pager.nextPage ?? Number(lastParam) + 1;
      return isUnvisitedPageParam(next, allPageParams) ? next : undefined;
    },
    select: (data) => ({ ...data, items: dedupePages(data.pages) }),
    staleTime: CATALOG_STALE_MS,
    gcTime: CATALOG_GC_MS,
    enabled,
  });
}

export function flattenPages(
  pages: { items?: PlexHDSearchItem[] }[] | undefined,
): PlexHDSearchItem[] {
  return dedupePages(pages);
}

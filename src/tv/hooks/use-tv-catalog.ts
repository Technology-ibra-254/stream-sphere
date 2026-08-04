import { useInfiniteQuery } from "@tanstack/react-query";
import { plexhd, type PlexHDPager, type PlexHDSearchItem } from "@/services/plexhd";

/**
 * Infinite catalogue feed for the TV shell.
 *
 * The old TV catalogue read from `ranking-list` and filtered by `type === 2`,
 * which returns nothing for Series on most responses — that is why the Series
 * page spun forever. We now page through the real `filter` endpoint instead,
 * which always returns typed, playable results.
 */
export function useTvFilterInfinite(type: 1 | 2, genre?: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: ["tv-filter", type, genre ?? "all"],
    initialPageParam: 1 as number | string,
    queryFn: async ({ pageParam }) =>
      plexhd.filter({ type, ...(genre ? { genre } : {}), page: pageParam ?? 1 }),
    getNextPageParam: (last: { items: PlexHDSearchItem[]; pager?: PlexHDPager }) =>
      last.pager?.hasMore ? (last.pager?.nextPage ?? undefined) : undefined,
    staleTime: 10 * 60 * 1000,
    enabled,
  });
}

export function flattenPages(
  pages: { items?: PlexHDSearchItem[] }[] | undefined,
): PlexHDSearchItem[] {
  const seen = new Set<string>();
  const out: PlexHDSearchItem[] = [];
  for (const p of pages ?? []) {
    for (const it of p.items ?? []) {
      if (!it?.detailPath || seen.has(it.detailPath)) continue;
      seen.add(it.detailPath);
      out.push(it);
    }
  }
  return out;
}

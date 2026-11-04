import type { PlexHDSearchItem } from "@/services/plexhd";

/**
 * Shared paging helpers for every infinite catalogue feed (genre, country,
 * network/brand). Centralising this guarantees identical behaviour everywhere:
 * a stable order, no repeated cards and no silently skipped items.
 */

/** Stable identity for a catalogue item across pages. */
export const itemKey = (i: PlexHDSearchItem) => i?.detailPath || i?.subjectId || "";

/**
 * Flatten paged results while removing duplicates and preserving the order in
 * which items were first seen. Later duplicates are dropped, never re-ordered.
 */
export function dedupePages(
  pages: Array<{ items?: PlexHDSearchItem[] } | undefined> | undefined,
): PlexHDSearchItem[] {
  const seen = new Set<string>();
  const out: PlexHDSearchItem[] = [];
  for (const page of pages ?? []) {
    for (const it of page?.items ?? []) {
      const key = itemKey(it);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(it);
    }
  }
  return out;
}

/** Cursor for the multi-source (network/brand) feed. */
export interface ProviderCursor {
  page: number;
  /** Only the source titles that still have more pages upstream. */
  titles: string[];
}

export function isUnvisitedPageParam(
  next: number | string,
  pageParams: Array<number | string>,
): boolean {
  return !pageParams.some((param) => String(param) === String(next));
}

/** Cache lifetimes shared by all catalogue queries. */
export const CATALOG_STALE_MS = 10 * 60 * 1000;
export const CATALOG_GC_MS = 60 * 60 * 1000;

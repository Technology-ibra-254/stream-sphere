# Switch listings to PlexHD catalog

## Goal
Every card on the homepage, category rows, hero slider, and genre pages comes from PlexHD's own catalog. Clicking a card opens a detail page keyed by PlexHD's `detailPath`, so streams always load — no title/year/runtime matching anywhere.

TMDB stays available for search-by-title and as a fallback for actor photos, but is no longer the source of the rows the user browses.

## What changes

### 1. New data hooks (PlexHD-native)
Add `src/hooks/use-plexhd.ts` with:
- `usePlexHome()` → mixed featured items (from `/home`)
- `usePlexTrending()` → trending row
- `usePlexRanking(type)` → top movies / top series
- `usePlexByGenre(type, genre, page)` → each category row (Action, Comedy, Horror, Romance, Sci-Fi, Thriller, Animation, etc.)
- `usePlexByCountry(type, country, page)` → regional rows (Nigeria, India, Korea, etc.)

All keyed by React Query, cached, paginated where supported.

### 2. Card shape
One shared `PlexCard` type: `{ subjectId, detailPath, title, imageUrl, releaseDate, genre, type, imdbRatingValue, duration, countryName }`. Every listing hook returns this shape, so rows and cards stop caring about TMDB ids.

### 3. Homepage + Browse pages
`src/pages/Index.tsx`, `src/pages/Browse.tsx`, `src/components/HeroSlider.tsx`, `src/components/MovieRow.tsx`, `src/components/MovieCard.tsx` are refactored to consume PlexCard rows. Rows to include:

```text
Trending Now                (trending)
Top Movies                  (ranking-list, type=1)
Top Series                  (ranking-list, type=2)
Featured                    (home)
Action / Comedy / Horror /
Romance / Thriller / Sci-Fi /
Animation                   (filter by genre × type)
From India / Nigeria /
Korea / Philippines /
United States               (filter by country)
```

Each row is guaranteed playable because PlexHD returned it.

### 4. New detail routes
Add two routes that use `detailPath` (URL-safe slug) instead of numeric TMDB ids:

- `/p/movie/:detailPath` → `PlexMovieDetail.tsx`
- `/p/tv/:detailPath` → `PlexSeriesDetail.tsx`

Both render header, poster, description, genres, rating, watchlist, inline quality picker (movies) or season/episode list (series), and the Play button. They pull metadata from the catalog item passed via route state (already available from the row) and stream sources from `plexhd.vidSource(detailPath, season, episode)` — same endpoint the player already uses.

Watch pages (`/watch/movie/:id`, `/watch/tv/:id`) get a parallel `/p/watch/movie/:detailPath` and `/p/watch/tv/:detailPath` that pass `detailPath` straight into `VideoPlayer` and skip resolution entirely.

### 5. Old TMDB pages
`MovieDetail.tsx`, `SeriesDetail.tsx`, `WatchMovie.tsx`, `WatchTV.tsx`, `use-tmdb.ts`, `lib/tmdb.ts`, and `services/plexhd.ts::resolveDetailPath` stay in place untouched. Existing bookmarks and any TMDB-keyed URLs keep working. Search still uses TMDB. Only the primary browsing surfaces switch over.

### 6. Search
Search page continues to use TMDB (fine — search results click through to the TMDB detail page, which still resolves via the matcher). Optionally a "PlexHD library" tab can be added later that searches `plexhd.search()` directly; not in this pass.

## Technical notes
- Endpoints already proxied by `plexhd-proxy` edge function. No backend or secret changes.
- `filter` endpoint respects `type` (1=movie, 2=series), `genre`, `country`, `page`. Pager returns `hasMore` and `nextPage` — used for infinite scroll on category pages.
- `ranking-list` ignores the `type` param on the server (returns the same list) — we call it once and split client-side by `item.type`.
- PlexHD durations come in seconds for `home`/`ranking-list`, strings for `filter` — normalized in the hook.
- Images come directly from PlexHD's CDN (`pbcdnw.aoneroom.com`) — no TMDB image URLs needed.
- `movie-details` returns errors on some slugs, so detail pages rely on the catalog row data (which is complete) plus `vid-source` for playback; no dependency on `movie-details`.
- All PlexCard clicks navigate with `state: { item }` so the detail page has the full row without a second network round-trip.

## Non-goals
- No changes to auth, downloads, offline sync, PlexHD proxy, video player internals, splash, or email templates.
- No removal of TMDB code — kept for search and legacy links.

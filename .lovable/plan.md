## Plan

### 1. Brand icon & link preview
- Upload `IMG_20260603_121515.jpg` via lovable-assets and reference it in:
  - `public/manifest.json` icons (192 + 512, generate sized PNGs).
  - `index.html` `<link rel="icon">`, `apple-touch-icon`, Open Graph `og:image` and Twitter `twitter:image`.
- Keep existing favicon fallback only if needed.

### 2. Streaming providers — keep exactly 3 working sources
Current iBlix2 (vidsrc.xyz), iBlix3 (vidsrc.pro), iBlix4 (vidsrc.cc) are flaky/blocked. Replace with reliable embeds, keep iBlix1 (VidKing) untouched. New lineup in `src/components/VideoPlayer.tsx`:
- **iBlix1** — VidKing (unchanged)
- **iBlix2** — 2Embed (`https://www.2embed.cc/embed/{id}` / `/embedtv/{id}&s=&e=`)
- **iBlix3** — AutoEmbed (`https://player.autoembed.cc/embed/movie/{id}` / `/tv/{id}/{s}/{e}`)
- Remove iBlix4 entirely (provider list, server menu, fallback chain).
- Update `VideoPlayer.providers.test.ts` to reflect 3 providers.

### 3. Download route fix
`dl.vidsrc.vip` no longer resolves (NXDOMAIN). Replace the download URL in `MovieDetail.tsx` and `SeriesDetail.tsx` with a working provider:
- Use `https://dlvidsrc.com/download/movie/{tmdbId}` style? Not reliable either.
- Switch to **vidsrc.to download mirror**: actually the most reliable working approach is to open `https://dl-vidsrc.xyz/{tmdbId}` — but this also dies often.
- Pragmatic fix: route Download to **vidking's built-in download** page: `https://www.vidking.net/download/movie/{id}` and for TV `https://www.vidking.net/download/tv/{id}/{s}/{e}`. This domain is alive (same as iBlix1).
- Update `DownloadSheet` copy to reflect "opens in new tab".

### 4. Trailer overlay + label (`MovieDetail.tsx` `TrailerHero`)
- Remove the gradient overlays that dim the video (keep only a thin bottom fade for text legibility if needed).
- Add a small "TRAILER" pill badge in the top-left corner over the video.
- Ensure pointer-events stay none on decorative layers.

### 5. Dark mode: dark gray instead of pure black
In `src/index.css` `.dark` block:
- `--background`: change from `0 0% 0%` (or current near-black) to `0 0% 9%` (#171717-ish).
- `--card` / `--popover`: `0 0% 12%`.
- `--secondary` / `--muted`: bump one step lighter accordingly.
- `--border`: `0 0% 18%`.
- Verify contrast for `--foreground` stays white.

### Files touched
- `public/manifest.json`, `index.html`, new `src/assets/iblix-icon.*`
- `src/components/VideoPlayer.tsx`, `src/components/VideoPlayer.providers.test.ts`
- `src/components/DownloadSheet.tsx` (copy only)
- `src/pages/MovieDetail.tsx`, `src/pages/SeriesDetail.tsx`
- `src/index.css`

### Out of scope
iBlix1 logic untouched. No business-logic or auth changes.

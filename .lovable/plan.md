## Android TV / Google TV Support for iBlix

Add a dedicated TV experience to the existing Capacitor Android app without changing any phone behavior. Phones, tablets, PWA, and web stay exactly as they are today; TVs get a 10-foot, remote-friendly interface.

### 1. Native Android manifest (`android/app/src/main/AndroidManifest.xml`)

- Add TV feature declarations:
  - `<uses-feature android:name="android.software.leanback" android:required="false" />`
  - `<uses-feature android:name="android.hardware.touchscreen" android:required="false" />`
  - `<uses-feature android:name="android.hardware.gamepad" android:required="false" />`
- Add a second launcher intent-filter on `MainActivity` with `android.intent.category.LEANBACK_LAUNCHER` so the app appears on the Android TV / Google TV home row.
- Add `android:banner="@drawable/tv_banner"` on the application (320x180 banner asset required by Leanback).
- Ensure `hardwareAccelerated="true"` and `configChanges` include `keyboard|keyboardHidden|navigation` so remote input doesn't recreate the activity.
- Keep the existing phone launcher intent-filter untouched.

### 2. TV banner asset

- New drawable `android/app/src/main/res/drawable-xhdpi/tv_banner.png` (320x180, iBlix wordmark on dark red).

### 3. WebView + MainActivity tuning (`MainActivity.java`)

- On start, detect `UiModeManager.getCurrentModeType() == UI_MODE_TYPE_TELEVISION`. If TV:
  - Enable hardware acceleration on the WebView.
  - Enable `setMediaPlaybackRequiresUserGesture(false)`.
  - Inject a `window.__IBLIX_TV__ = true` flag into the WebView before first navigation so the React app can branch.
  - Set default focus to the WebView and forward DPAD key events.
- Handle `KEYCODE_BACK`, `KEYCODE_MEDIA_PLAY_PAUSE`, `KEYCODE_DPAD_CENTER` at the activity level and dispatch them into the WebView.

### 4. Device detection in the web app

New hook `src/hooks/use-tv.ts`:

- Returns `true` when any of: `window.__IBLIX_TV__` flag, `navigator.userAgent` contains `Android TV` / `GoogleTV` / `AFT` (Fire TV) / `BRAVIA`, or the media query `(pointer: coarse) and (hover: none) and (min-width: 960px)` matches on Android with no touch.
- Cached once at app boot to avoid re-renders.

### 5. TV layout shell

- New `src/tv/` folder with a self-contained TV shell:
  - `TvApp.tsx` — top-level layout: left rail nav (Home / Movies / Series / Search / Me), main content area, focus manager.
  - `TvHome.tsx`, `TvBrowse.tsx`, `TvDetail.tsx`, `TvSearch.tsx`, `TvPlayer.tsx`, `TvMe.tsx` — 10-foot versions of the existing pages, reusing existing data hooks (`use-tmdb`, `use-subscription`, etc.) so business logic is not duplicated.
  - `TvCard.tsx`, `TvRow.tsx`, `TvButton.tsx` — focusable primitives with a bright white 4px focus ring, 1.08 scale on focus, and smooth spring transitions.
- `src/App.tsx` renders `<TvApp />` when `useTv()` is true, otherwise the current router. Zero changes to existing components.

### 6. DPAD focus system

- Add `@noriginmedia/norigin-spatial-navigation` (lightweight, ~10kb, actively maintained) to manage focus across rows and rails.
- Wrap each focusable primitive with `useFocusable()`; parent rows use `FocusContext` so DPAD LEFT/RIGHT moves inside a row and UP/DOWN moves between rows.
- Auto-focus the first hero card on route change; BACK returns to previous route or exits at the home root.

### 7. TV video player

- `TvPlayer.tsx` wraps the existing `VideoPlayer` but overlays a remote-friendly control bar:
  - CENTER = play/pause toggle
  - DPAD LEFT / RIGHT = seek −/+ 10s (hold for continuous scrub)
  - DPAD UP = show controls; DOWN = hide
  - BACK = exit player
  - MENU / `KEYCODE_INFO` = open settings sheet (quality, subtitles, next episode)
- Controls auto-hide after 4s of inactivity, reappear on any key press.
- Reuses existing subtitle blob-URL pipeline and auto-next-episode logic from `PlexWatch`.

### 8. Performance for slower TV chipsets

- In `TvApp`, disable non-essential framer-motion animations (splash zoom, hero parallax) via a `prefers-reduced-motion`-style flag when TV is detected.
- Skip the SplashScreen animation on TV (show a static frame for <400ms then route).
- Lazy-load TV routes with `React.lazy` so the initial TV bundle is small.
- Guard CSS: avoid `backdrop-filter` on TV (many Android TV WebViews render it as a black box) — use solid `bg-black/85` fallbacks inside `src/tv/`.

### 9. Preservation guarantees

- No edits to phone pages, phone components, auth, downloads, offline, premium, updater, or theming.
- `capacitor.config.ts`, existing plugins (DownloadPlugin, OfflinePlugin), and Supabase functions are untouched.
- All new code lives in `src/tv/`, `src/hooks/use-tv.ts`, and native manifest/activity edits.

### 10. Testing checklist

- Phone build (Android 8–14): launcher icon, home, browse, detail, watch, downloads, premium, me — all identical to today.
- TV build: Chromecast with Google TV, generic Android TV emulator (API 30/33), Fire TV stick.
- Remote-only navigation completes: launch → browse → detail → play → pause → back → home.
- Focus never disappears; BACK from the root exits.

### After you pull

```
npm install
npm run build
npx cap sync android
npx cap run android      # or open in Android Studio and deploy to a TV emulator
```

TV emulator: Android Studio → Device Manager → Create Device → TV → Android TV (1080p).

Read the Lovable Capacitor guide for background on the sync flow: https://lovable.dev/blog/2025-03-27-mobile-development-with-capacitor

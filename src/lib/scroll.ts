/**
 * Scroll behaviour helper. Returns "auto" (instant) whenever the app runs in
 * perf mode (Android app / TV) so scrolling never animates and stays snappy.
 */
export function scrollBehavior(): ScrollBehavior {
  if (typeof document === "undefined") return "smooth";
  return document.documentElement.classList.contains("perf-mode") ? "auto" : "smooth";
}

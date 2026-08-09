import { useEffect, useRef } from "react";
import { prefetchImages } from "@/lib/image-prefetch";

/**
 * Warms the image cache for a horizontally scrollable row while it is still
 * below the fold. Once the row gets within ~1.5 viewports of the visible area
 * its posters are prefetched in the background so scrolling feels instant.
 *
 * Attach the returned ref to the row's outermost element.
 */
export function usePrefetchRowImages(urls: Array<string | null | undefined>) {
  const ref = useRef<HTMLElement | null>(null);
  const urlsRef = useRef(urls);
  urlsRef.current = urls;

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        prefetchImages(urlsRef.current, 14);
      },
      { rootMargin: "150% 0px 150% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
    // Re-observe when the number of items changes (new page loaded).
  }, [urls.length]);

  return ref;
}

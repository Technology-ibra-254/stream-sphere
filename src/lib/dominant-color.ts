// Extracts the dominant (saturated) colour from an image via a small canvas.
// Results are cached in localStorage so returning slides don't re-decode.

const CACHE_KEY = "iblix:dominantColor:v1";

const loadCache = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
  } catch {
    return {};
  }
};

const saveCache = (c: Record<string, string>) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch {}
};

export const extractDominantColor = (
  img: HTMLImageElement
): { r: number; g: number; b: number } | null => {
  try {
    const size = 32;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    const buckets: Record<string, { r: number; g: number; b: number; count: number }> = {};
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a < 200) continue;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx > 240 && mn > 230) continue; // near-white
      if (mx < 25) continue; // near-black
      if (mx - mn < 22) continue; // greys
      const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
      const bkt = buckets[key] || (buckets[key] = { r: 0, g: 0, b: 0, count: 0 });
      bkt.r += r; bkt.g += g; bkt.b += b; bkt.count++;
    }
    let best: { r: number; g: number; b: number; count: number } | null = null;
    for (const k in buckets) if (!best || buckets[k].count > best.count) best = buckets[k];
    if (!best) return null;
    return {
      r: Math.round(best.r / best.count),
      g: Math.round(best.g / best.count),
      b: Math.round(best.b / best.count),
    };
  } catch {
    return null;
  }
};

/**
 * Load an image and resolve its dominant colour as "r,g,b".
 * Safe against CORS-tainted canvases (resolves null, keeps previous colour).
 */
export const getDominantColor = (src: string): Promise<string | null> => {
  const cache = loadCache();
  if (cache[src]) return Promise.resolve(cache[src]);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      const c = extractDominantColor(img);
      if (c) {
        const rgb = `${c.r},${c.g},${c.b}`;
        cache[src] = rgb;
        saveCache(cache);
        resolve(rgb);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
};

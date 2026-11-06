import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { useCallback, useEffect, useState } from "react";
import { putBlob, getBlob, deleteBlob, OFFLINE_IDB_PREFIX } from "@/services/offline-storage";
import { isFreshDirectUrl } from "@/services/plexhd";
import { directProxyUrl } from "@/services/plexhd-direct";

const isNative = Capacitor.isNativePlatform();

/* ---------------- Types ---------------- */

export interface DownloadItem {
  id: string;

  tmdbId: number;

  title: string;

  posterUrl?: string;

  type: "movie" | "tv";

  season?: number;

  episode?: number;

  /** PlexHD detailPath — required to route offline playback back through /p/watch. */
  plexDetailPath?: string;

  quality: number;

  filename: string;

  /** Signed URL retained as metadata; media bytes use directUrl or the media proxy. */
  url: string;

  /** Raw upstream URL — tried first so bytes never touch our backend. */
  directUrl?: string;

  subtitleBlobId?: string;

  subtitleFilename?: string;

  subtitleLanguage?: string;

  localPath?: string;

  downloadedAt?: number;

  addedAt: number;

  sizeMB?: number;

  progress: number;

  received: number;

  total: number;

  status:
    | "queued"
    | "downloading"
    | "paused"
    | "done"
    | "error"
    | "cloud";

  error?: string;
}

/* ---------------- Local Storage ---------------- */

const META_KEY = "iblix_downloads";

function loadMeta(): DownloadItem[] {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveMeta(items: DownloadItem[]) {
  localStorage.setItem(META_KEY, JSON.stringify(items));
}

/* ---------------- Event Bus ---------------- */

type Listener = (items: DownloadItem[]) => void;

const listeners = new Set<Listener>();

let state: DownloadItem[] = loadMeta();

function emit() {
  saveMeta(state);

  listeners.forEach((listener) => listener(state));
}

function syncItem(id: string) {
  const item = state.find((d) => d.id === id);
  if (!item || item.status === "cloud") return;
  void import("@/services/downloads-sync").then((m) => m.queueRemoteDownload(item));
}

function update(id: string, patch: Partial<DownloadItem>) {
  state = state.map((item) =>
    item.id === id
      ? {
          ...item,
          ...patch,
        }
      : item
  );

  emit();
  syncItem(id);
}

/* ---------------- Helpers ---------------- */

export function formatBytes(bytes: number) {
  if (!bytes) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];

  const i = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${(bytes / Math.pow(1024, i)).toFixed(
    i === 0 ? 0 : 1
  )} ${units[i]}`;
}

/* ---------------- Download Engine ---------------- */

// Partial chunk store keyed by download id — kept in memory so a network
// blip can be resumed from where we left off (Range: bytes=received-)
// without re-downloading what we already have.
const partialChunks: Map<string, Uint8Array[]> = new Map();
// Active abort controllers keyed by download id — enables pause on the web.
const abortControllers: Map<string, AbortController> = new Map();

/**
 * Re-mint a source URL for the same title/quality when its raw source is
 * missing or expired.
 */
async function resignUrl(
  item: DownloadItem,
): Promise<{ url: string; directUrl?: string } | null> {
  if (!item.plexDetailPath) return null;
  try {
    const { plexhd } = await import("@/services/plexhd");
    const src = await plexhd.vidSource(
      item.plexDetailPath,
      item.season ?? 0,
      item.episode ?? 0,
      { forceRefresh: true },
    );
    const streams = src.stream ?? [];
    const match =
      streams.find((s) => s.quality === item.quality) ??
      [...streams].sort((a, b) => b.quality - a.quality)[0];
    if (!match?.downloadUrl) return null;
    return { url: match.downloadUrl, directUrl: match.directUrl };
  } catch {
    return null;
  }
}

/**
 * Video bytes must bypass Supabase; use the raw source and dedicated media proxy.
 */
function byteSources(item: DownloadItem): string[] {
  return item.directUrl
    ? [item.directUrl, directProxyUrl(item.directUrl)]
    : [];
}

async function saveSubtitleSidecar(item: DownloadItem) {
  if (!item.subtitleBlobId || !item.subtitleFilename) return;
  const subtitleBlob = await getBlob(item.subtitleBlobId);
  if (!subtitleBlob) throw new Error("The selected subtitle is no longer available.");

  if (isNative) {
    await Filesystem.writeFile({
      path: item.subtitleFilename,
      data: await subtitleBlob.text(),
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
    });
    return;
  }

  const subtitleUrl = URL.createObjectURL(subtitleBlob);
  const subtitleLink = document.createElement("a");
  subtitleLink.href = subtitleUrl;
  subtitleLink.download = item.subtitleFilename;
  document.body.appendChild(subtitleLink);
  subtitleLink.click();
  subtitleLink.remove();
  setTimeout(() => URL.revokeObjectURL(subtitleUrl), 60_000);
}

async function startDownload(item: DownloadItem, resume = false) {


  update(item.id, {
    status: "downloading",
    ...(resume ? {} : { progress: 0, received: 0, total: 0 }),
    error: undefined,
  });

  const current = state.find((d) => d.id === item.id) ?? item;
  const resumeFrom = resume ? current.received || 0 : 0;
  if (!resume) partialChunks.delete(item.id);

  // Refresh missing/expiring direct sources before attempting a download.
  try {
    const exp = Number(new URL(item.url, window.location.origin).searchParams.get("exp"));
    const proxyIsStale = Number.isFinite(exp) && exp > 0 && exp * 1000 < Date.now() + 60_000;
    const sourceIsStale = !!item.directUrl && !isFreshDirectUrl(item.directUrl, 60);
    if (!item.directUrl || proxyIsStale || sourceIsStale) {
      const fresh = await resignUrl(item);
      if (fresh) {
        item = { ...item, url: fresh.url, directUrl: fresh.directUrl ?? item.directUrl };
        update(item.id, { url: fresh.url, directUrl: fresh.directUrl ?? item.directUrl });
      }
    }
  } catch { /* not a signed URL — use as-is */ }

  try {


    if (isNative) {

      // The plugin echoes back its own (possibly normalised / redirected) URL,
      // so a strict `event.url !== item.url` check silently dropped every
      // progress event and the UI sat at 0% for the whole download.
      const sameUrl = (a: string, b: string) => {
        if (a === b) return true;
        try {
          const ua = new URL(a, window.location.origin);
          const ub = new URL(b, window.location.origin);
          return ua.pathname === ub.pathname && ua.host === ub.host;
        } catch {
          return false;
        }
      };

      let activeSource: string | null = null;
      const progressListener = await Filesystem.addListener(
        "progress",
        (event: { url: string; bytes: number; contentLength: number }) => {
          const cur = state.find((d) => d.id === item.id);
          if (!cur) return;
          if (event.url && activeSource && !sameUrl(event.url, activeSource)) return;
          update(item.id, {
            status: cur.status === "paused" ? cur.status : "downloading",
            received: event.bytes,
            total: event.contentLength || cur.total,
            progress: event.contentLength
              ? Math.min(1, event.bytes / event.contentLength)
              : cur.progress,
          });
        }
      );

      try {
        // The dedicated media proxy is the fallback; never relay movie bytes
        // through a Supabase Edge Function.
        const sources = byteSources(item);
        let result: { path?: string } | null = null;
        let lastErr: unknown = null;
        for (const src of sources) {
          try {
            activeSource = src;
            result = await Filesystem.downloadFile({
              url: src,
              path: item.filename,
              directory: Directory.Documents,
              progress: true,
            });
            break;
          } catch (e) {
            lastErr = e;
          }
        }
        if (!result) throw lastErr ?? new Error("Unable to download movie.");
        update(item.id, { localPath: result.path ?? "" });

        await saveSubtitleSidecar(state.find((d) => d.id === item.id) ?? item);

        const finished = state.find((d) => d.id === item.id);
        update(item.id, {
          status: "done",
          progress: 1,
          received: finished?.received || finished?.total || 0,
          localPath: result.path ?? "",
          downloadedAt: Date.now(),
        });
      } finally {
        await progressListener.remove();
      }

      return;
    }


    /* ---------- Web fallback with range-resume ---------- */

    const headers: Record<string, string> = {};
    if (resumeFrom > 0) headers.Range = `bytes=${resumeFrom}-`;
    const controller = new AbortController();
    abortControllers.set(item.id, controller);
    // Source order: raw upstream first, then the dedicated media proxy if CORS
    // or an upstream restriction prevents a direct browser download.
    let response: Response | null = null;
    const maxAttempts = 3;
    let resigned = false;
    let sources = byteSources(item);
    let srcIdx = 0;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const src = sources[srcIdx];
      if (!src) break;
      try {
        response = await fetch(src, { headers, signal: controller.signal });
      } catch (e) {
        if (controller.signal.aborted) throw e;
        response = null;
        // Raw source blocked (usually CORS) — step to the proxy URL.
        if (srcIdx < sources.length - 1) { srcIdx += 1; continue; }
        if (attempt === maxAttempts) break;
        await new Promise((r) => setTimeout(r, 1500 * attempt));
        continue;
      }
      if (response.ok) break;
      // Raw source rejected the request — fall back to the proxy URL.
      if (srcIdx < sources.length - 1) { srcIdx += 1; continue; }
      // Signed URL expired mid-flight — mint a new one once and retry.
      if (response.status === 403 && !resigned) {
        resigned = true;
        const fresh = await resignUrl(item);
        if (fresh?.directUrl) {
          item = { ...item, url: fresh.url, directUrl: fresh.directUrl ?? item.directUrl };
          update(item.id, { url: fresh.url, directUrl: fresh.directUrl ?? item.directUrl });
          sources = byteSources(item);
          srcIdx = 0;
          continue;
        }
      }
      const transient = response.status === 429 || response.status >= 500;
      if (!transient || attempt === maxAttempts) break;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }


    if (!response || !response.ok || !response.body) {
      // If server ignored/refused the Range request, restart from scratch.
      if (resumeFrom > 0 && response && response.status !== 206) {
        partialChunks.delete(item.id);
        update(item.id, { received: 0, progress: 0 });
        return startDownload(item, false);
      }
      if (response?.status === 429) {
        throw new Error("Source is busy right now. Please try again in a moment.");
      }
      throw new Error("Unable to download movie.");
    }

    const partialContent = response.status === 206;
    const contentLen = Number(response.headers.get("content-length")) || 0;
    let total = current.total || 0;
    if (partialContent) {
      const cr = response.headers.get("content-range"); // bytes X-Y/Z
      const match = cr?.match(/\/(\d+)/);
      if (match) total = Number(match[1]);
    } else if (contentLen) {
      total = contentLen;
    }
    // Chunked responses have no content-length — fall back to the catalogue
    // size so the bar moves instead of freezing at 0%.
    if (!total && item.sizeMB) total = Math.round(item.sizeMB * 1024 * 1024);


    const reader = response.body.getReader();

    const chunks: Uint8Array[] = partialContent
      ? (partialChunks.get(item.id) ?? [])
      : [];
    partialChunks.set(item.id, chunks);
    let received = partialContent ? resumeFrom : 0;

    while (true) {

      const { done, value } = await reader.read();

      if (done) break;

      if (value) {

        chunks.push(value);

        received += value.length;

        update(item.id, {
          received,
          total,
          progress: total
            ? received / total
            : 0,
        });
      }
    }

    // Assemble the fetched blob.
    const blob = new Blob(chunks as BlobPart[], { type: "video/mp4" });

    // Persist the blob to IndexedDB so it can be played back offline
    // through the iBlix VideoPlayer even after the tab is closed.
    await putBlob(item.id, blob);

    await saveSubtitleSidecar(state.find((d) => d.id === item.id) ?? item);

    // Also trigger a browser "Save As" so the user has a copy in their
    // OS downloads folder (best-effort — some in-app browsers block this).
    try {
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = item.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch { /* ignore — offline copy in IDB is what matters */ }

    partialChunks.delete(item.id);

    update(item.id, {
      status: "done",
      progress: 1,
      received,
      total,
      localPath: `${OFFLINE_IDB_PREFIX}${item.id}`,
      downloadedAt: Date.now(),
    });

  } catch (e) {

    const cur = state.find((d) => d.id === item.id);
    // Pause aborts the fetch — keep the paused status set by manager.pause().
    if (cur?.status === "paused") {
      // no-op — partial chunks are retained for range-resume via retry()
    } else {
      update(item.id, {
        status: "error",
        error:
          e instanceof Error
            ? e.message
            : "Download failed",
      });
    }

  } finally {
    abortControllers.delete(item.id);
  }

    }

/* ---------------- Multi-download queue ----------------
 * Downloads are scheduled through a module-level queue so several titles can
 * be requested at once without saturating the connection. Two run in parallel;
 * the rest sit in "queued" until a slot frees up. Because the queue lives at
 * module scope it survives route changes.
 */

const MAX_CONCURRENT = 2;
const pendingQueue: { item: DownloadItem; resume: boolean }[] = [];
let activeCount = 0;

function pump() {
  while (activeCount < MAX_CONCURRENT && pendingQueue.length > 0) {
    const next = pendingQueue.shift()!;
    // A download cancelled/paused while waiting must not start.
    const live = state.find((d) => d.id === next.item.id);
    if (!live || live.status === "paused" || live.status === "done") continue;
    activeCount++;
    void startDownload(next.item, next.resume).finally(() => {
      activeCount--;
      pump();
    });
  }
}

function schedule(item: DownloadItem, resume = false) {
  if (pendingQueue.some((q) => q.item.id === item.id)) return;
  pendingQueue.push({ item, resume });
  pump();
}

/* ---------------- Manager ---------------- */

export const downloadsManager = {

  list: () => state,

  /** Insert a remote-only entry (from another device). Skips if already present. */
  injectRemote(item: DownloadItem) {
    if (state.some((d) => d.id === item.id)) return;
    state = [...state, item];
    emit();
  },


  enqueue(
    meta: Omit<
      DownloadItem,
      | "addedAt"
      | "status"
      | "progress"
      | "received"
      | "total"
    >
  ) {

    const existing = state.find((d) => d.id === meta.id);
    if (existing) {
      if (meta.subtitleBlobId && meta.subtitleFilename) {
        const subtitleUpdate = {
          ...existing,
          subtitleBlobId: meta.subtitleBlobId,
          subtitleFilename: meta.subtitleFilename,
          subtitleLanguage: meta.subtitleLanguage,
        };
        if (existing.status === "done") {
          update(existing.id, { ...subtitleUpdate, status: "downloading", error: undefined });
          void saveSubtitleSidecar(subtitleUpdate).then(
            () => update(existing.id, { status: "done", error: undefined }),
            (error: unknown) => update(existing.id, {
              status: "error",
              error: error instanceof Error ? error.message : "Could not save the selected subtitle.",
            }),
          );
        } else {
          update(existing.id, {
            subtitleBlobId: meta.subtitleBlobId,
            subtitleFilename: meta.subtitleFilename,
            subtitleLanguage: meta.subtitleLanguage,
          });
        }
      }
      return;
    }

    const item: DownloadItem = {

      ...meta,

      addedAt: Date.now(),

      progress: 0,

      received: 0,

      total: 0,

      status: "queued",

    };

    state = [item, ...state];

    emit();
    syncItem(item.id);

    schedule(item);

  },

  /** Start (or restart) a download for a cloud-only entry from another device. */
  rehydrate(id: string) {
    const item = state.find((d) => d.id === id);
    if (!item || item.status !== "cloud") return;
    schedule({ ...item, status: "queued", progress: 0, received: 0, total: 0 });
  },

  /**
   * Resume/retry a failed or paused download. Uses HTTP Range on the web so
   * the download continues from where it stopped instead of restarting.
   */
  retry(id: string) {
    const item = state.find((d) => d.id === id);
    if (!item) return;
    if (item.status !== "error" && item.status !== "paused") return;
    schedule(item, true);
  },

  /** Pause an in-flight web download. Native downloads can't be paused mid-flight. */
  pause(id: string) {
    const item = state.find((d) => d.id === id);
    if (!item) return;
    if (item.status !== "downloading" && item.status !== "queued") return;
    update(id, { status: "paused" });
    const controller = abortControllers.get(id);
    if (controller) {
      try { controller.abort(); } catch { /* noop */ }
    }
  },

  /** Alias for retry — resume a paused download. */
  resume(id: string) {
    const item = state.find((d) => d.id === id);
    if (!item || item.status !== "paused") return;
    schedule(item, true);
  },


  remove(id: string) {

    const item = state.find((d) => d.id === id);
    state = state.filter((d) => d.id !== id);
    emit();

    // Remove from remote library too.
    void import("@/services/downloads-sync").then((m) => m.deleteRemoteDownload(id));

    // Purge the underlying file/blob so storage is actually freed.
    if (item) {
      if (isNative && item.localPath && !item.localPath.startsWith(OFFLINE_IDB_PREFIX)) {
        Filesystem.deleteFile({ path: item.filename, directory: Directory.Documents }).catch(() => {});
      } else {
        void deleteBlob(id);
      }
      if (item.subtitleFilename && isNative) {
        Filesystem.deleteFile({ path: item.subtitleFilename, directory: Directory.Documents }).catch(() => {});
      }
      if (item.subtitleBlobId) void deleteBlob(item.subtitleBlobId);
    }

  },

  async movieExists(filename: string) {

    if (!isNative) return null;

    try {
      const stat = await Filesystem.stat({
        path: filename,
        directory: Directory.Documents,
      });
      return { exists: true, path: stat.uri };
    } catch {
      return { exists: false, path: "" };
    }

  },

  subscribe(listener: Listener) {

    listeners.add(listener);

    return () => { listeners.delete(listener); };

  },

};

/* ---------------- Hook ---------------- */

export function useDownloads() {

  const [items, setItems] =
    useState<DownloadItem[]>(state);

  useEffect(() => {

    const unsub =
      downloadsManager.subscribe(setItems);

    return () => { unsub(); };

  }, []);

  return items;

}

/* ---------------- Storage ---------------- */

export function useStorageEstimate() {

  const [info, setInfo] =
    useState<{
      usage: number;
      quota: number;
    } | null>(null);

  const refresh = useCallback(async () => {

    // On native (Android/iOS), use real device storage
    if (Capacitor.isNativePlatform()) {
      try {
        const { Device } = await import("@capacitor/device");
        const d = await Device.getInfo();
        const total = (d as any).realDiskTotal ?? (d as any).diskTotal ?? 0;
        const free = (d as any).realDiskFree ?? (d as any).diskFree ?? 0;
        if (total > 0) {
          setInfo({ usage: Math.max(0, total - free), quota: total });
          return;
        }
      } catch (e) {
        // fall through to browser estimate
      }
    }

    if (!navigator.storage?.estimate) return;

    const estimate =
      await navigator.storage.estimate();

    setInfo({

      usage: estimate.usage || 0,

      quota: estimate.quota || 0,

    });

  }, []);

  useEffect(() => {

    void refresh();

  }, [refresh]);

  return {

    info,

    refresh,

  };

         }

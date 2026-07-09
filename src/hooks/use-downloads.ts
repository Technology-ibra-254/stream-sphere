import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { useCallback, useEffect, useState } from "react";
import { putBlob, deleteBlob, OFFLINE_IDB_PREFIX } from "@/services/offline-storage";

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

  quality: number;

  filename: string;

  url: string;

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
    | "error";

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

async function startDownload(item: DownloadItem) {

  update(item.id, {
    status: "downloading",
    progress: 0,
  });

  try {

    if (isNative) {

      const progressListener = await Filesystem.addListener(
        "progress",
        (event: { url: string; bytes: number; contentLength: number }) => {
          if (event.url !== item.url) return;
          update(item.id, {
            received: event.bytes,
            total: event.contentLength,
            progress: event.contentLength
              ? event.bytes / event.contentLength
              : 0,
          });
        }
      );

      try {
        const result = await Filesystem.downloadFile({
          url: item.url,
          path: item.filename,
          directory: Directory.Documents,
          progress: true,
        });

        update(item.id, {
          status: "done",
          progress: 1,
          localPath: result.path ?? "",
          downloadedAt: Date.now(),
        });
      } finally {
        await progressListener.remove();
      }

      return;
    }

    /* ---------- Web fallback ---------- */

    const response = await fetch(item.url);

    if (!response.ok || !response.body) {
      throw new Error("Unable to download movie.");
    }

    const total =
      Number(response.headers.get("content-length")) || 0;

    const reader = response.body.getReader();

    let received = 0;

    const chunks: Uint8Array[] = [];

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

    update(item.id, {
      status: "done",
      progress: 1,
      received,
      total,
      localPath: `${OFFLINE_IDB_PREFIX}${item.id}`,
      downloadedAt: Date.now(),
    });

  } catch (e) {

    update(item.id, {
      status: "error",
      error:
        e instanceof Error
          ? e.message
          : "Download failed",
    });

  }

    }

/* ---------------- Manager ---------------- */

export const downloadsManager = {

  list: () => state,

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

    if (state.some((d) => d.id === meta.id)) {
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

    void startDownload(item);

  },

  remove(id: string) {

    const item = state.find((d) => d.id === id);
    state = state.filter((d) => d.id !== id);
    emit();

    // Purge the underlying file/blob so storage is actually freed.
    if (item) {
      if (isNative && item.localPath && !item.localPath.startsWith(OFFLINE_IDB_PREFIX)) {
        Filesystem.deleteFile({ path: item.filename, directory: Directory.Documents }).catch(() => {});
      } else {
        void deleteBlob(id);
      }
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

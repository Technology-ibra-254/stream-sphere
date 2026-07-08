import { registerPlugin } from "@capacitor/core";
import { Capacitor } from "@capacitor/core";
import { useCallback, useEffect, useState } from "react";

const isNative = Capacitor.isNativePlatform();

/* ---------------- Plugins ---------------- */

const DownloadPlugin = registerPlugin<{
  downloadMovie(options: {
    url: string;
    filename: string;
  }): Promise<{
    downloadId: number;
  }>;
}>("DownloadPlugin");

const OfflinePlugin = registerPlugin<{
  movieExists(options: {
    filename: string;
  }): Promise<{
    exists: boolean;
    path: string;
  }>;
}>("OfflinePlugin");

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

      await DownloadPlugin.downloadMovie({
        url: item.url,
        filename: item.filename,
      });

      const waitForDownload = async () => {

        const result = await OfflinePlugin.movieExists({
          filename: item.filename,
        });

        if (result.exists) {

          update(item.id, {
            status: "done",
            progress: 1,
            localPath: result.path,
            downloadedAt: Date.now(),
          });

          return;
        }

        setTimeout(waitForDownload, 2000);
      };

      waitForDownload();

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

    update(item.id, {
      status: "done",
      progress: 1,
      received,
      total,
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

    state = state.filter((d) => d.id !== id);

    emit();

  },

  async movieExists(filename: string) {

    if (!isNative) return null;

    return OfflinePlugin.movieExists({
      filename,
    });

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

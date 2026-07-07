import { registerPlugin } from "@capacitor/core";
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { LocalNotifications } from "@capacitor/local-notifications";
import { useCallback, useEffect, useState } from "react";
const isNative = Capacitor.isNativePlatform();
const DownloadPlugin = registerPlugin<{
  downloadMovie(options: {
    url: string;
    filename: string;
  }): Promise<void>;
}>("DownloadPlugin");
const OfflinePlugin = registerPlugin<{
  movieExists(options: {
    filename: string;
  }): Promise<{
    exists: boolean;
    path: string;
    webPath: string;
  }>;
}>("OfflinePlugin");
async function saveToDevice(filename: string, blob: Blob): Promise<string | undefined> {
  if (!isNative) return;
const permission = await Filesystem.checkPermissions();

if (permission.publicStorage !== "granted") {
  await Filesystem.requestPermissions();
}
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const base64 = btoa(binary);

  await Filesystem.mkdir({
  path: "iBlix Movie Streams",
  directory: Directory.Documents,
  recursive: true,
}).catch(() => {});

await Filesystem.writeFile({
  path: `iBlix Movie Streams/${filename}`,
  data: base64,
  directory: Directory.Documents,
});

const uri = await Filesystem.getUri({
  path: `iBlix Movie Streams/${filename}`,
  directory: Directory.Documents,
});

return uri.uri;

  return uri.uri;
}

export interface DownloadItem {
  id: string;               // unique per video/quality/season/ep
  tmdbId: number;
  title: string;
  posterUrl?: string;
  type: "movie" | "tv";
  season?: number;
  episode?: number;
  quality: number;          // 720, 1080…
  localPath?: string;
downloadedAt?: number;
  filename: string;
  url: string;              // source url (proxied)
  sizeMB?: number;
  addedAt: number;
  status: "queued" | "downloading" | "paused" | "done" | "error";
  progress: number;         // 0..1
  received: number;         // bytes
  total: number;            // bytes (if known)
  error?: string;
}

const META_KEY = "iblix_downloads_meta";
const DB_NAME = "iblix_downloads";
const STORE = "blobs";

// ---------- IndexedDB helpers ----------
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(id: string, blob: Blob) {
  const db = await openDB();
  return new Promise<void>((res, rej) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, id);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

async function idbGet(id: string): Promise<Blob | undefined> {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, "readonly");
    const rq = tx.objectStore(STORE).get(id);
    rq.onsuccess = () => res(rq.result as Blob | undefined);
    rq.onerror = () => rej(rq.error);
  });
}

async function idbDelete(id: string) {
  const db = await openDB();
  return new Promise<void>((res, rej) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

// ---------- Meta (localStorage) ----------
function loadMeta(): DownloadItem[] {
  try { return JSON.parse(localStorage.getItem(META_KEY) || "[]"); } catch { return []; }
}
function saveMeta(items: DownloadItem[]) {
  localStorage.setItem(META_KEY, JSON.stringify(items));
}

// ---------- Event bus ----------
type Listener = (items: DownloadItem[]) => void;
const listeners = new Set<Listener>();
let state: DownloadItem[] = loadMeta();
const controllers = new Map<string, AbortController>();

function emit() {
  saveMeta(state);
  listeners.forEach((l) => l(state));
}
function update(id: string, patch: Partial<DownloadItem>) {
  state = state.map((d) => (d.id === id ? { ...d, ...patch } : d));
  emit();
}

async function startDownload(item: DownloadItem) {
  const ctrl = new AbortController();
controllers.set(item.id, ctrl);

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

    const checkDownload = async () => {

  const result = await OfflinePlugin.movieExists({
    filename: item.filename,
  });

  if (result.exists) {

    update(item.id, {
      status: "done",
      progress: 1,
      downloadedAt: Date.now(),
      localPath: result.path,
    });

  } else {

    setTimeout(checkDownload, 2000);

  }
};

checkDownload();

return;
  }

  // Web download continues below...
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    const total = Number(res.headers.get("content-length") || 0);
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.length;
        update(item.id, {
          received,
          total: total || received,
          progress: total ? received / total : 0,
        });
      }
    }
    const blob = new Blob(chunks as BlobPart[], { type: "video/mp4" });

const filename = item.filename;

let localPath = "";

if (isNative) {
  await Filesystem.requestPermissions();

  localPath = await saveToDevice(filename, blob);
} else {
  await idbPut(item.id, blob);
  localPath = filename;
}
    update(item.id, {
  status: "done",
  progress: 1,
  received,
  total: total || received,
  sizeMB: Math.round((received / (1024 * 1024)) * 10) / 10,
  downloadedAt: Date.now(),
  localPath,
});
  } catch (e) {
    if ((e as Error).name === "AbortError") {
      update(item.id, { status: "paused" });
    } else {
      update(item.id, { status: "error", error: (e as Error).message });
    }
  } finally {
    controllers.delete(item.id);
  }
}

export const downloadsManager = {
  list: () => state,
  enqueue(meta: Omit<DownloadItem, "addedAt" | "status" | "progress" | "received" | "total">) {
    if (state.some((d) => d.id === meta.id)) return;
    const item: DownloadItem = {
      ...meta,
      addedAt: Date.now(),
      status: "queued",
      progress: 0,
      received: 0,
      total: 0,
    };
    state = [item, ...state];
    emit();
    void startDownload(item);
  },
  cancel(id: string) {
    controllers.get(id)?.abort();
  },
  resume(id: string) {
    const item = state.find((d) => d.id === id);
    if (item && item.status !== "downloading" && item.status !== "done") {
      void startDownload(item);
    }
  },
  async remove(id: string) {
    controllers.get(id)?.abort();
    try { await idbDelete(id); } catch { /* ignore */ }
    state = state.filter((d) => d.id !== id);
    emit();
  },
  async getBlobUrl(id: string): Promise<string | undefined> {
    const blob = await idbGet(id);
    return blob ? URL.createObjectURL(blob) : undefined;
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => { listeners.delete(l); };
  },
};

export function useDownloads() {
  const [items, setItems] = useState<DownloadItem[]>(state);
  useEffect(() => {
    const unsub = downloadsManager.subscribe(setItems);
    return () => { unsub; };
  }, []);
  return items;
}

export function useStorageEstimate() {
  const [info, setInfo] = useState<{ usage: number; quota: number } | null>(null);
  const refresh = useCallback(async () => {
    if (!navigator.storage?.estimate) return;
    const est = await navigator.storage.estimate();
    setInfo({ usage: est.usage || 0, quota: est.quota || 0 });
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return { info, refresh };
}

export function formatBytes(n: number): string {
  if (!n) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

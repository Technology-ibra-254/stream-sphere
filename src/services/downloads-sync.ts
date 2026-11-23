// Cross-device sync for the user's download library metadata.
// The actual video blob stays local to the device that downloaded it; this
// service mirrors the list of downloads (title, poster, source URL, etc.) so
// a user signed in on another device can see everything they downloaded and
// re-download it there.
import { supabase } from "@/integrations/supabase/client";
import { downloadsManager, type DownloadItem } from "@/hooks/use-downloads";

const PENDING: Map<string, ReturnType<typeof setTimeout>> = new Map();

async function getUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

function toRow(userId: string, item: DownloadItem) {
  return {
    user_id: userId,
    download_id: item.id,
    tmdb_id: item.tmdbId,
    media_type: item.type,
    title: item.title,
    poster_url: item.posterUrl ?? null,
    season: item.season ?? 0,
    episode: item.episode ?? 0,
    quality: item.quality ?? 0,
    filename: item.filename,
    source_url: item.url,
    plex_detail_path: item.plexDetailPath ?? null,
    size_mb: item.sizeMB ?? (item.total ? item.total / (1024 * 1024) : null),
    downloaded_at: item.downloadedAt ? new Date(item.downloadedAt).toISOString() : null,
  };
}

/** Debounced upsert of a single download row. */
export function queueRemoteDownload(item: DownloadItem) {
  const existing = PENDING.get(item.id);
  if (existing) clearTimeout(existing);
  const t = setTimeout(async () => {
    PENDING.delete(item.id);
    const userId = await getUserId();
    if (!userId) return;
    await supabase
      .from("user_downloads")
      .upsert(toRow(userId, item), { onConflict: "user_id,download_id" });
  }, 800);
  PENDING.set(item.id, t);
}

export async function deleteRemoteDownload(downloadId: string) {
  const userId = await getUserId();
  if (!userId) return;
  await supabase
    .from("user_downloads")
    .delete()
    .eq("user_id", userId)
    .eq("download_id", downloadId);
}

/** Pull the user's downloads library and merge into local state. */
export async function pullAllRemoteDownloads() {
  const userId = await getUserId();
  if (!userId) return;
  const { data, error } = await supabase
    .from("user_downloads")
    .select("download_id, tmdb_id, media_type, title, poster_url, season, episode, quality, filename, source_url, plex_detail_path, size_mb, downloaded_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(500);
  if (error || !data) return;

  const local = downloadsManager.list();
  const localById = new Map(local.map((d) => [d.id, d] as const));

  for (const r of data) {
    if (localById.has(r.download_id)) continue; // keep local (has blob/progress)
    downloadsManager.injectRemote({
      id: r.download_id,
      tmdbId: r.tmdb_id,
      type: r.media_type as "movie" | "tv",
      title: r.title,
      posterUrl: r.poster_url ?? undefined,
      season: r.season || undefined,
      episode: r.episode || undefined,
      quality: r.quality || 0,
      filename: r.filename,
      url: r.source_url,
      plexDetailPath: r.plex_detail_path ?? undefined,
      sizeMB: r.size_mb ?? undefined,
      downloadedAt: r.downloaded_at ? new Date(r.downloaded_at).getTime() : undefined,
      addedAt: new Date(r.created_at).getTime(),
      progress: 0,
      received: 0,
      total: 0,
      // On a different device, the blob isn't here — surface as "cloud" so
      // the UI shows it and allows re-download.
      status: "cloud",
    });
  }
}

/** Push all local downloads on first sign-in (best-effort). */
export async function pushAllLocalDownloads() {
  const userId = await getUserId();
  if (!userId) return;
  const local = downloadsManager.list().filter((d) => d.status !== "cloud");
  if (local.length === 0) return;
  const rows = local.map((d) => toRow(userId, d));
  await supabase.from("user_downloads").upsert(rows, { onConflict: "user_id,download_id" });
}

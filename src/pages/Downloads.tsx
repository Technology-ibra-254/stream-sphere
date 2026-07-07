import { Capacitor } from "@capacitor/core";
import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Download, Trash2, Play, Pause, RefreshCw, HardDrive, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { downloadsManager, useDownloads, useStorageEstimate, formatBytes } from "@/hooks/use-downloads";

const StatusPill = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    downloading: "bg-primary/20 text-primary",
    queued: "bg-secondary text-muted-foreground",
    paused: "bg-yellow-500/20 text-yellow-500",
    done: "bg-emerald-500/20 text-emerald-400",
    error: "bg-destructive/20 text-destructive",
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${styles[status]}`}>
      {status}
    </span>
  );
};

const Downloads = () => {
  const items = useDownloads();
  const { info, refresh } = useStorageEstimate();

useEffect(() => {
  refresh();
}, [refresh, items]);
  const navigate = useNavigate();

  const totalUsedByDownloads = useMemo(
    () => items.reduce((s, i) => s + (i.received || 0), 0),
    [items]
  );

  const openBlob = async (id: string) => {
  const item = items.find((i) => i.id === id);

  if (!item) return;

  if (Capacitor.isNativePlatform() && item.localPath) {
    window.open(Capacitor.convertFileSrc(item.localPath), "_blank");
    return;
  }

  const url = await downloadsManager.getBlobUrl(id);

  if (url) {
    window.open(url, "_blank", "noopener");
  }
};

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20 pb-28 px-4 sm:px-6 max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center">
            <Download className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground leading-tight">Downloads</h1>
            <p className="text-xs text-muted-foreground">Saved to this device</p>
          </div>
        </div>

        {/* Storage card */}
        <div className="rounded-2xl border border-border bg-card p-4 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <HardDrive className="h-4 w-4 text-primary" />
            <p className="text-sm font-bold text-foreground">Device Storage</p>
          </div>
          {info ? (
            <>
              <div className="h-2 rounded-full bg-secondary overflow-hidden mb-2">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${Math.min(100, (info.usage / (info.quota || 1)) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Used <span className="text-foreground font-semibold">{formatBytes(info.usage)}</span></span>
                <span>Free {formatBytes(Math.max(0, info.quota - info.usage))}</span>
                <span>Total {formatBytes(info.quota)}</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-2">
                Downloads on this device: <span className="text-foreground font-semibold">{formatBytes(totalUsedByDownloads)}</span>
              </p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">Storage info unavailable in this browser.</p>
          )}
        </div>

        {items.length === 0 ? (
          <div className="text-center py-16">
            <Download className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-foreground font-semibold">No downloads yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Tap the download button on any movie or episode.
            </p>
            <button
              onClick={() => navigate("/")}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-bold"
            >
              Browse content
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((d) => (
              <motion.div
                key={d.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3 rounded-xl border border-border bg-card p-3"
              >
                {d.posterUrl ? (
                  <img src={d.posterUrl} alt={d.title} className="w-16 h-24 rounded-lg object-cover" />
                ) : (
                  <div className="w-16 h-24 rounded-lg bg-secondary" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground truncate">{d.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {d.type === "tv" && (d.season || d.episode)
                          ? `S${d.season}·E${d.episode} • `
                          : ""}
                        {d.quality}p • {formatBytes(d.received)}
                        {d.total && d.status === "downloading" ? ` / ${formatBytes(d.total)}` : ""}
                      </p>
                    </div>
                    <StatusPill status={d.status} />
                  </div>

                  <div className="mt-2 h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div
                      className={`h-full ${d.status === "error" ? "bg-destructive" : "bg-primary"}`}
                      style={{ width: `${Math.round((d.progress || (d.status === "done" ? 1 : 0)) * 100)}%` }}
                    />
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    {d.status === "downloading" && (
                      <button
                        onClick={() => downloadsManager.cancel(d.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
                      >
                        <Pause className="h-3.5 w-3.5" /> Pause
                      </button>
                    )}
                    {(d.status === "paused" || d.status === "error") && (
                      <button
                        onClick={() => downloadsManager.resume(d.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Resume
                      </button>
                    )}
                    {d.status === "done" && (
                      <button
                        onClick={() => openBlob(d.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" /> Play
                      </button>
                    )}
                    <button
                      onClick={() => downloadsManager.remove(d.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-destructive ml-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>

                  {d.error && (
                    <p className="mt-1 text-[11px] text-destructive flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> {d.error}
                    </p>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default Downloads;

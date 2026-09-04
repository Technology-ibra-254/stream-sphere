import { useState } from "react";
import { motion } from "framer-motion";
import { Mic, Play, Download, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { DJ_TITLES, type DjTitle, type DjEpisode } from "@/lib/dj-translated";
import { useLanguage } from "@/contexts/LanguageContext";

const SwahiliDj = () => {
  const { t } = useLanguage();
  const [active, setActive] = useState<DjTitle | null>(null);
  const [episode, setEpisode] = useState<DjEpisode | null>(null);

  const src = episode?.videoUrl ?? active?.videoUrl;
  const download = episode?.downloadUrl ?? episode?.videoUrl ?? active?.downloadUrl ?? active?.videoUrl;

  const open = (item: DjTitle) => {
    setActive(item);
    setEpisode(item.episodes?.[0] ?? null);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
            <Mic className="h-3.5 w-3.5" />
            {t("dj.badge")}
          </div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("dj.title")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("dj.subtitle")}</p>
        </motion.div>

        {DJ_TITLES.length === 0 ? (
          <div className="rounded-2xl border border-border/60 bg-secondary/40 p-8 text-center">
            <Mic className="mx-auto mb-3 h-8 w-8 text-primary" />
            <p className="text-sm font-semibold text-foreground">{t("dj.emptyTitle")}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{t("dj.emptyBody")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-5">
            {DJ_TITLES.map((item) => (
              <button
                key={item.id}
                onClick={() => open(item)}
                className="keep-dark group text-left"
              >
                <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-secondary shadow-lg ring-1 ring-border/50 transition group-hover:ring-primary/60">
                  {item.poster ? (
                    <img src={item.poster} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center px-2 text-center text-xs font-bold text-muted-foreground">
                      {item.title}
                    </div>
                  )}
                  <span className="absolute left-2 top-2 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                    {item.dj}
                  </span>
                </div>
                <p className="mt-2 truncate text-sm font-semibold text-foreground">{item.title}</p>
                <p className="text-xs text-muted-foreground">
                  {[item.year, item.kind === "series" ? `${item.episodes?.length ?? 0} eps` : null]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="keep-dark w-full max-w-4xl rounded-2xl bg-neutral-950 p-4 ring-1 ring-white/10">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-white">{active.title}</p>
                <p className="truncate text-xs text-white/60">
                  {active.dj}
                  {episode ? ` • ${episode.label}` : ""}
                </p>
              </div>
              <button
                onClick={() => {
                  setActive(null);
                  setEpisode(null);
                }}
                aria-label="Close"
                className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {src ? (
              <video src={src} controls autoPlay playsInline className="aspect-video w-full rounded-xl bg-black" />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-black text-sm text-white/60">
                <Play className="mr-2 h-4 w-4" />
                {t("dj.noSource")}
              </div>
            )}

            {active.description && <p className="mt-3 text-sm text-white/70">{active.description}</p>}

            {active.episodes?.length ? (
              <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                {active.episodes.map((ep) => (
                  <button
                    key={ep.label}
                    onClick={() => setEpisode(ep)}
                    className={`flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      episode?.label === ep.label
                        ? "bg-primary text-primary-foreground"
                        : "bg-white/10 text-white/70 hover:bg-white/20"
                    }`}
                  >
                    {ep.label}
                  </button>
                ))}
              </div>
            ) : null}

            {download && (
              <a
                href={download}
                download
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
              >
                <Download className="h-4 w-4" />
                {t("dj.download")}
              </a>
            )}
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
};

export default SwahiliDj;

import { motion, AnimatePresence } from "framer-motion";
import { Download, X, Smartphone, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { useInstallDialog } from "@/components/InstallAppDialog";
import { openUrl } from "@/lib/open-url";

interface DownloadSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  posterUrl?: string;
  downloadUrl: string;
}

/**
 * Half-screen bottom sheet that lets the user download.
 * Stays on top of the watch page so the player remains visible above it.
 */
export const DownloadSheet = ({ open, onClose, title, posterUrl, downloadUrl }: DownloadSheetProps) => {
  const isInstalledApp = useInstalledApp();
  const { openInstallDialog } = useInstallDialog();

  const handleDownload = () => {
    if (isInstalledApp) {
      openUrl(downloadUrl);
      onClose();
    } else {
      onClose();
      // Slight delay so sheet exit animation finishes first
      setTimeout(() => openInstallDialog(), 200);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Dim only the bottom half */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-x-0 bottom-0 top-1/2 z-[80] bg-black/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed inset-x-0 bottom-0 z-[81] h-1/2 bg-card border-t border-border rounded-t-2xl shadow-2xl flex flex-col safe-bottom"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-2 pb-1">
              <div className="w-12 h-1.5 rounded-full bg-muted-foreground/40" />
            </div>

            <div className="flex items-center justify-between px-5 pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Download className="h-5 w-5 text-primary" />
                <h3 className="font-extrabold text-foreground">Download</h3>
              </div>
              <button
                onClick={onClose}
                aria-label="Close download sheet"
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <div className="flex gap-3 mb-5">
                {posterUrl && (
                  <img
                    src={posterUrl}
                    alt={title}
                    className="w-16 h-24 rounded-lg object-cover ring-1 ring-border shadow"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-muted-foreground font-bold">Ready to download</p>
                  <p className="font-extrabold text-foreground line-clamp-2">{title}</p>
                </div>
              </div>

              {!isInstalledApp ? (
                <p className="text-sm text-muted-foreground font-semibold mb-4">
                  Downloads are available in the iBlix app. Install the app to save movies & shows for offline viewing.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground font-semibold mb-4">
                  We'll open the secure download link. Save it to your device to watch offline.
                </p>
              )}

              <Button
                onClick={handleDownload}
                className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold gap-2"
              >
                {isInstalledApp ? (
                  <>
                    <Download className="h-4 w-4" /> Start Download
                  </>
                ) : (
                  <>
                    <Smartphone className="h-4 w-4" /> Get the App
                  </>
                )}
              </Button>

              {!isInstalledApp && (
                <p className="text-[11px] text-muted-foreground text-center mt-3 flex items-center justify-center gap-1 font-bold">
                  <Globe className="h-3 w-3" /> Web version supports streaming only
                </p>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

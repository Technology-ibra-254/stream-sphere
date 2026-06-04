import { motion, AnimatePresence } from "framer-motion";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DownloadSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  posterUrl?: string;
  downloadUrl: string;
}

/**
 * Half-screen bottom sheet that lets the user download.
 * Download links (vidsrc.vip etc.) block iframe embedding via X-Frame-Options,
 * which makes the in-app webview render blank — so we always hand off to the
 * system browser via a real anchor click. This works in PWAs, WebViews, and web.
 */
export const DownloadSheet = ({ open, onClose, title, posterUrl, downloadUrl }: DownloadSheetProps) => {
  const handleDownload = () => {
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
    onClose();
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

              <p className="text-sm text-muted-foreground font-semibold mb-4">
                We'll open the download page in a new browser tab. Tap the <span className="font-extrabold text-foreground">Download</span> button there to save the file to your device.
              </p>

              <Button
                onClick={handleDownload}
                className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold gap-2"
              >
                <Download className="h-4 w-4" /> Start Download
              </Button>

              {/* Hidden hint — functionality intact via handleDownload */}

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

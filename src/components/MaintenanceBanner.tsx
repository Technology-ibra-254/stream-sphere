import { useEffect, useState } from "react";
import { Megaphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const DISMISS_KEY = "iblix_maintenance_notice_v1_dismissed";

const MaintenanceBanner = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem(DISMISS_KEY)) {
      const t = setTimeout(() => setOpen(true), 400);
      return () => clearTimeout(t);
    }
  }, []);

  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-neutral-900 p-6 shadow-2xl">
        <button
          onClick={close}
          className="absolute right-3 top-3 rounded-full p-1.5 text-white/60 hover:text-white hover:bg-white/10"
          aria-label="Dismiss"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Megaphone className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-extrabold text-white">Maintenance Notice</h2>
        </div>

        <div className="space-y-3 text-sm leading-relaxed text-white/80">
          <p>Dear Users,</p>
          <p>
            iBlix is currently undergoing scheduled maintenance as we work on a major update
            to bring full Android TV compatibility and improve the overall app experience.
          </p>
          <p>
            During this period, the streaming and download features have been temporarily
            paused. We sincerely apologize for the inconvenience and appreciate your patience
            while we complete these improvements.
          </p>
          <p>
            The updated version of the app is expected to be available on the iBK Store
            {" "}
            (<a
              href="https://ibkdigitaltech.com/store/iblix"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2"
            >ibkdigitaltech.com/store/iblix</a>)
            {" "}within the next few days. This release will include significant new features,
            performance improvements, and enhanced stability.
          </p>
          <p>
            As a token of our appreciation, all Premium users will receive compensation for
            the downtime.
          </p>
          <p>Thank you for your continued support and understanding. We look forward to bringing you an even better iBlix experience very soon.</p>
        </div>

        <Button onClick={close} className="mt-6 w-full font-extrabold">
          I Understand
        </Button>
      </div>
    </div>
  );
};

export default MaintenanceBanner;

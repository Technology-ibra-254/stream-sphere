import { useNavigate } from "react-router-dom";
import { Mic, ChevronRight } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

/** Entry point on the homepage into the Swahili DJ-translated section. */
const SwahiliDjBanner = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="px-4 sm:px-6">
      <button
        onClick={() => navigate("/swahili")}
        className="keep-dark flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-primary/25 via-primary/10 to-transparent p-4 text-left ring-1 ring-primary/30 transition hover:ring-primary/60"
      >
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Mic className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-foreground">{t("dj.title")}</span>
          <span className="block truncate text-xs text-muted-foreground">{t("dj.subtitle")}</span>
        </span>
        <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
      </button>
    </div>
  );
};

export default SwahiliDjBanner;

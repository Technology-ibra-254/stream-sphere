import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChevronLeft, Info, Mail,
  HelpCircle, ChevronRight, Eye, Download, Loader2, Languages, Check,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Sun, Moon } from "lucide-react";
import { NotificationIcon } from "@/components/icons/NotificationIcon";
import { PrivacyShieldIcon } from "@/components/icons/PrivacyShieldIcon";
import { TermsClipboardIcon } from "@/components/icons/TermsClipboardIcon";
import BottomNav from "@/components/BottomNav";
import UpdateDialog from "@/components/UpdateDialog";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { openUrl } from "@/lib/open-url";
import {
  canCheckForNativeUpdates,
  checkForUpdate,
  type UpdateManifest,
} from "@/services/app-updater";
import { toast } from "sonner";



const SETTINGS_SECTIONS = [
  {
    title: "General",
    titleKey: "settings.section.general" as const,
    items: [
      { icon: Moon, key: "Theme", label: "Dark Theme", desc: "Toggle dark or light appearance", action: "theme-toggle" as const },
      { icon: NotificationIcon, key: "Notifications", labelKey: "settings.notifications" as const, descKey: "settings.notifications.desc" as const, action: "toggle" as const },
      { icon: Eye, key: "Autoplay", labelKey: "settings.autoplay" as const, descKey: "settings.autoplay.desc" as const, action: "toggle" as const },
    ],
  },
  {
    title: "Legal",
    titleKey: "settings.section.legal" as const,
    items: [
      { icon: PrivacyShieldIcon, key: "Privacy", labelKey: "settings.privacy" as const, descKey: "settings.privacy.desc" as const, to: "/privacy" },
      { icon: TermsClipboardIcon, key: "Terms", labelKey: "settings.terms" as const, descKey: "settings.terms.desc" as const, to: "/terms" },
    ],
  },
  {
    title: "Support",
    titleKey: "settings.section.support" as const,
    items: [
      { icon: HelpCircle, key: "HelpCenter", labelKey: "settings.helpCenter" as const, descKey: "settings.helpCenter.desc" as const, to: "/help" },
      { icon: Mail, key: "Email", labelKey: "settings.email" as const, description: "iblix.app@gmail.com", href: "mailto:iblix.app@gmail.com" },
    ],
  },
  {
    title: "About",
    titleKey: "settings.section.about" as const,
    items: [
      { icon: Info, key: "Credits", labelKey: "settings.credits" as const, descKey: "settings.credits.desc" as const, to: "/about" },
    ],
  },
];

const Settings = () => {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const isInstalledApp = useInstalledApp();
  const { language, setLanguage, languages, t } = useLanguage();
  const [languageOpen, setLanguageOpen] = useState(false);


  const [toggles, setToggles] = useState<Record<string, boolean>>({
    Notifications: true,
    Autoplay: true,
  });

  // In-app update state (Android only).
  const showUpdateRow = canCheckForNativeUpdates();
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateManifest, setUpdateManifest] = useState<UpdateManifest | undefined>();

  const handleCheckForUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    try {
      const status = await checkForUpdate();
      if (status.hasUpdate && status.manifest) {
        setUpdateManifest(status.manifest);
      } else {
        toast.success(t("settings.upToDate"));
      }
    } catch (err) {
      console.error(err);
      toast.error(t("settings.updateFailed"));
    } finally {
      setCheckingUpdate(false);
    }
  };

  const visibleSections = isInstalledApp
    ? SETTINGS_SECTIONS.filter((section) => section.title !== "Downloads")
    : SETTINGS_SECTIONS;

  return (
    <div className="page-surface min-h-screen bg-background text-foreground">
      {/* Netflix-style header */}
      <header className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="max-w-2xl mx-auto flex items-center gap-3 px-4 h-14">
          <button
            onClick={() => navigate(-1)}
            className="text-foreground/90 hover:text-foreground -ml-1 p-1"
            aria-label={t("settings.back")}
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2.4} />
          </button>
          <h1 className="text-[17px] font-extrabold tracking-tight">{t("settings.title")}</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-5 pb-28">
        <div className="space-y-6">


          {/* App language */}
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              {t("settings.language")}
            </p>
            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              <button
                type="button"
                onClick={() => setLanguageOpen((o) => !o)}
                className="w-full flex items-center gap-4 px-4 py-3.5 hover:bg-secondary active:bg-accent transition-colors text-left"
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-secondary text-foreground flex-shrink-0">
                  <Languages className="h-[18px] w-[18px]" strokeWidth={2} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold tracking-tight text-foreground">{t("settings.appLanguage")}</p>
                  <p className="text-[12.5px] text-muted-foreground truncate">{language.native} · {language.label}</p>
                </div>
                <ChevronRight
                  className={`h-4 w-4 text-muted-foreground flex-shrink-0 transition-transform ${languageOpen ? "rotate-90" : ""}`}
                />
              </button>
              {languageOpen && (
                <div className="border-t border-border">
                  {languages.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => { setLanguage(l.code); setLanguageOpen(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary active:bg-accent transition-colors text-left"
                    >
                      <span className="flex-1 min-w-0">
                        <span className="block text-[14px] font-semibold text-foreground">{l.native}</span>
                        <span className="block text-[12px] text-foreground/45">{l.label}</span>
                      </span>
                      {l.code === language.code && <Check className="h-4 w-4 text-primary flex-shrink-0" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.section>

          {visibleSections.map((section, si) => (
            <motion.section
              key={section.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: si * 0.05 }}
            >
              <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {t(section.titleKey)}
              </p>
              <div className="bg-card rounded-2xl border border-border overflow-hidden">
                {section.items.map((item: any, idx: number) => {
                  const Icon = item.icon;
                  const isToggle = item.action === "toggle";
                  const isThemeToggle = item.action === "theme-toggle";
                  const rowClasses = `flex items-center gap-4 px-4 py-3.5 transition-colors ${
                    idx !== section.items.length - 1 ? "border-b border-border" : ""
                  } ${isToggle ? "" : "hover:bg-secondary active:bg-accent cursor-pointer"}`;

                  const content = (
                    <div className={rowClasses}>
                      <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-secondary text-foreground flex-shrink-0">
                        <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-semibold tracking-tight text-foreground">{t(item.labelKey)}</p>
                        <p className="text-[12.5px] text-foreground/50 truncate">{item.descKey ? t(item.descKey) : item.description}</p>
                      </div>
                      {isThemeToggle ? (
                        <button
                          type="button"
                          onClick={toggleTheme}
                          className={`relative w-[46px] h-[26px] rounded-full transition-colors duration-200 flex-shrink-0 ${
                            theme === "dark" ? "bg-primary" : "bg-neutral-300 dark:bg-neutral-700"
                          }`}
                          aria-pressed={theme === "dark"}
                        >
                          <span
                            className={`absolute top-1/2 -translate-y-1/2 left-[3px] w-[20px] h-[20px] rounded-full bg-white shadow-md transition-transform duration-200 ease-in-out ${
                              theme === "dark" ? "translate-x-[20px]" : "translate-x-0"
                            }`}
                          />
                        </button>
                      ) : isToggle ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setToggles((prev) => ({ ...prev, [item.key]: !prev[item.key] }));
                          }}
                          className={`relative w-[46px] h-[26px] rounded-full transition-colors duration-200 flex-shrink-0 ${
                            toggles[item.key] ? "bg-primary" : "bg-secondary"
                          }`}
                          aria-pressed={!!toggles[item.key]}
                        >
                          <span
                            className={`absolute top-1/2 -translate-y-1/2 left-[3px] w-[20px] h-[20px] rounded-full bg-white shadow-md transition-transform duration-200 ease-in-out ${
                              toggles[item.key] ? "translate-x-[20px]" : "translate-x-0"
                            }`}
                          />
                        </button>
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      )}
                    </div>
                  );

                  if (item.to) return <Link key={item.key} to={item.to}>{content}</Link>;
                  if (item.href) {
                    return (
                      <div key={item.key} onClick={() => openUrl(item.href!)}>
                        {content}
                      </div>
                    );
                  }
                  return <div key={item.key}>{content}</div>;
                })}
              </div>
            </motion.section>
          ))}

          {/* App update — Android install only */}
          {showUpdateRow && (
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * visibleSections.length }}
            >
              <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {t("settings.section.app")}
              </p>
              <div className="bg-card rounded-2xl border border-border overflow-hidden">
                <button
                  type="button"
                  onClick={handleCheckForUpdate}
                  disabled={checkingUpdate}
                  className="w-full flex items-center gap-4 px-4 py-3.5 hover:bg-secondary active:bg-accent disabled:opacity-60 transition-colors text-left"
                >
                  <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-secondary text-foreground flex-shrink-0">
                    {checkingUpdate ? (
                      <Loader2 className="h-[18px] w-[18px] animate-spin" />
                    ) : (
                      <Download className="h-[18px] w-[18px]" strokeWidth={2} />
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold tracking-tight text-foreground">
                      {t("settings.checkUpdates")}
                    </p>
                    <p className="text-[12.5px] text-foreground/50 truncate">
                      {checkingUpdate ? t("settings.checking") : t("settings.latestBuild")}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-foreground/30 flex-shrink-0" />
                </button>
              </div>
            </motion.section>
          )}
        </div>

        <div className="mt-10 text-center">
          <p className="text-[10px] tracking-[0.3em] uppercase text-foreground/40 font-bold">{t("settings.tagline")}</p>
          <p className="text-[11px] text-foreground/30 mt-2">v1.0.0 · iBlix Team</p>
        </div>
      </div>

      {updateManifest && (
        <UpdateDialog
          forceOpen
          initialManifest={updateManifest}
          onClose={() => setUpdateManifest(undefined)}
        />
      )}

      <BottomNav />
    </div>
  );
};

export default Settings;

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { translate, type TranslationKey } from "@/lib/i18n";

export interface AppLanguage {
  code: string;
  label: string;
  native: string;
  rtl?: boolean;
}

export const APP_LANGUAGES: AppLanguage[] = [
  { code: "en", label: "English", native: "English" },
  { code: "sw", label: "Swahili", native: "Kiswahili" },
  { code: "fr", label: "French", native: "Français" },
  { code: "es", label: "Spanish", native: "Español" },
  { code: "pt", label: "Portuguese", native: "Português" },
  { code: "de", label: "German", native: "Deutsch" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "ar", label: "Arabic", native: "العربية", rtl: true },
];

const STORAGE_KEY = "iblix.language";

interface LanguageValue {
  language: AppLanguage;
  setLanguage: (code: string) => void;
  languages: AppLanguage[];
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageValue | undefined>(undefined);

const resolve = (code?: string | null) =>
  APP_LANGUAGES.find((l) => l.code === code) ?? APP_LANGUAGES[0];

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [code, setCode] = useState<string>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return stored;
      const nav = navigator.language?.slice(0, 2);
      return resolve(nav).code;
    } catch {
      return "en";
    }
  });

  const language = resolve(code);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language.code);
    } catch {
      /* storage unavailable */
    }
    document.documentElement.lang = language.code;
    document.documentElement.dir = language.rtl ? "rtl" : "ltr";
  }, [language]);

  const t = useCallback(
    (key: TranslationKey) => translate(language.code, key),
    [language.code],
  );

  const value = useMemo<LanguageValue>(
    () => ({ language, setLanguage: setCode, languages: APP_LANGUAGES, t }),
    [language, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
};

import { useEffect, type ReactNode } from "react";

export type Theme = "dark";

/**
 * The app is dark-mode only. This provider simply locks the document
 * to the dark theme; there is no light theme and no toggle.
 */
export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("dark");
    root.classList.remove("light");
    root.style.colorScheme = "dark";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", "#1a1a1a");
    try {
      localStorage.removeItem("iblix_theme");
    } catch {
      /* storage unavailable */
    }
  }, []);

  return <>{children}</>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => ({
  theme: "dark" as Theme,
  setTheme: () => {},
  toggleTheme: () => {},
});

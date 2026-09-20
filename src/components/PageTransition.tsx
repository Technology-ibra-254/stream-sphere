import { useLocation } from "react-router-dom";
import type { ReactNode } from "react";

/**
 * Lightweight page transition: a keyed fade/slide wrapper that re-mounts on
 * every route change. Uses a CSS animation so it costs nothing on Android/TV
 * (perf-mode disables all animations globally).
 */
const PageTransition = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  return (
    <div key={location.pathname} className="animate-fade-in">
      {children}
    </div>
  );
};

export default PageTransition;

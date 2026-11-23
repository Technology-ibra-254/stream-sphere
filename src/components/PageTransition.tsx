import { useLocation } from "react-router-dom";
import type { ReactNode } from "react";

/**
 * Hardware-accelerated cinematic page transition:
 * Smoothly glides and fades pages into place on route changes with zero layout thrash.
 */
const PageTransition = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  return (
    <div key={location.pathname} className="page-transition-wrapper">
      {children}
    </div>
  );
};

export default PageTransition;

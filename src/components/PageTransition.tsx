import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

/**
 * Hardware-accelerated slide-left page transition:
 * Smoothly slides pages from right to left on route changes with zero layout thrash.
 */
const PageTransition = ({ children }: { children: ReactNode }) => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <div key={location.pathname} className="page-transition-wrapper">
      {children}
    </div>
  );
};

export default PageTransition;

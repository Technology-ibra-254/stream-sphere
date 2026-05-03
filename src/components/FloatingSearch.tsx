import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";

/** Floating search FAB on mobile, bottom-left, above the BottomNav. */
const FloatingSearch = () => {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate("/search")}
      aria-label="Search"
      className="fixed md:hidden bottom-20 left-4 z-40 w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/30 hover:bg-primary/90 active:scale-95 transition-all"
    >
      <Search className="h-5 w-5" />
    </button>
  );
};

export default FloatingSearch;

import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Layers } from "lucide-react";

export interface CategoryDef {
  label: string;
  genre: string;
  type: 1 | 2;
  accent: string;
}

export const CATEGORIES: CategoryDef[] = [
  { label: "Action", genre: "Action", type: 1, accent: "from-red-900 to-neutral-900" },
  { label: "Thriller", genre: "Thriller", type: 1, accent: "from-slate-700 to-neutral-900" },
  { label: "Horror", genre: "Horror", type: 1, accent: "from-neutral-800 to-black" },
  { label: "Comedy", genre: "Comedy", type: 1, accent: "from-amber-800 to-neutral-900" },
  { label: "Drama", genre: "Drama", type: 1, accent: "from-purple-900 to-neutral-900" },
  { label: "Romance", genre: "Romance", type: 1, accent: "from-rose-900 to-neutral-900" },
  { label: "Sci-Fi", genre: "Sci-Fi", type: 1, accent: "from-cyan-900 to-neutral-900" },
  { label: "Fantasy", genre: "Fantasy", type: 1, accent: "from-indigo-900 to-neutral-900" },
  { label: "Adventure", genre: "Adventure", type: 1, accent: "from-emerald-900 to-neutral-900" },
  { label: "Animation", genre: "Animation", type: 1, accent: "from-sky-900 to-neutral-900" },
  { label: "Crime", genre: "Crime", type: 1, accent: "from-stone-700 to-neutral-900" },
  { label: "Mystery", genre: "Mystery", type: 1, accent: "from-teal-900 to-neutral-900" },
  { label: "Family", genre: "Family", type: 1, accent: "from-orange-900 to-neutral-900" },
  { label: "Documentary", genre: "Documentary", type: 1, accent: "from-lime-900 to-neutral-900" },
  { label: "Drama Series", genre: "Drama", type: 2, accent: "from-purple-900 to-neutral-900" },
  { label: "Action Series", genre: "Action", type: 2, accent: "from-red-900 to-neutral-900" },
  { label: "Comedy Series", genre: "Comedy", type: 2, accent: "from-amber-800 to-neutral-900" },
  { label: "Mystery Series", genre: "Mystery", type: 2, accent: "from-teal-900 to-neutral-900" },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Full-screen, Netflix-style category picker opened from the "Categories" tab. */
const CategoriesSheet = ({ open, onClose }: Props) => {
  const navigate = useNavigate();

  const go = (c: CategoryDef) => {
    onClose();
    navigate(`/browse?type=${c.type === 2 ? "tv" : "movie"}&genre=${encodeURIComponent(c.genre)}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-xl overflow-y-auto"
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-16">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-black text-white tracking-tight">Browse Categories</h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close categories"
                className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {CATEGORIES.map((c, i) => (
                <motion.button
                  key={`${c.label}-${c.type}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02, duration: 0.25 }}
                  onClick={() => go(c)}
                  className={`relative overflow-hidden rounded-xl bg-gradient-to-br ${c.accent} h-20 sm:h-24 px-4 flex items-end pb-3 text-left ring-1 ring-white/10 hover:ring-white/40 transition`}
                >
                  <span className="text-white font-black text-sm sm:text-base tracking-tight">
                    {c.label}
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CategoriesSheet;

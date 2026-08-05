import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Layers } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import { CATEGORIES, categoryHref, type CategoryDef } from "@/lib/categories";
import { PROVIDERS } from "@/lib/providers";
import { usePlexByGenre } from "@/hooks/use-plexhd";
import { getCachedThumb, setCachedThumb } from "@/lib/category-thumb-cache";

/**
 * Category tile with real catalogue artwork behind the label. The poster is
 * cached per category so repeat visits paint instantly instead of popping in.
 */
const CategoryTile = ({ cat, index }: { cat: CategoryDef; index: number }) => {
  const navigate = useNavigate();
  const key = `cat:${cat.type}:${cat.genre}`;
  const cached = getCachedThumb(key);
  const { data } = usePlexByGenre(cat.type, cat.genre);
  const poster = data?.find((i) => i.imageUrl)?.imageUrl;

  useEffect(() => {
    if (poster) setCachedThumb(key, poster);
  }, [poster, key]);

  const art = cached || poster;

  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (index % 12) * 0.03, duration: 0.3 }}
      onClick={() => navigate(categoryHref(cat))}
      className={`group relative h-28 sm:h-36 overflow-hidden rounded-2xl bg-gradient-to-br ${cat.accent} text-left ring-1 ring-white/10 transition-all duration-300 hover:ring-white/40 active:scale-[0.97]`}
    >
      {art && (
        <img
          src={art}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-45 transition-transform duration-500 group-hover:scale-110"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <span className="absolute bottom-3 left-4 right-3 text-white font-black text-base sm:text-lg tracking-tight drop-shadow">
        {cat.label}
      </span>
    </motion.button>
  );
};

const Categories = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-white/10 bg-black/70 px-4 py-3 backdrop-blur-xl">
        <button
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Layers className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-black tracking-tight text-white">Categories</h1>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {CATEGORIES.map((c, i) => (
            <CategoryTile key={`${c.label}-${c.type}`} cat={c} index={i} />
          ))}
        </div>

        <h2 className="mb-4 mt-10 text-lg font-black tracking-tight text-white">Networks</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {PROVIDERS.map((p, i) => (
            <motion.button
              key={p.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (i % 10) * 0.03, duration: 0.3 }}
              onClick={() => navigate(`/browse?provider=${p.id}`)}
              className={`flex h-24 items-center justify-center rounded-2xl ${p.bg} ring-1 ring-white/10 transition-all duration-300 hover:ring-white/40 active:scale-[0.97] sm:h-28`}
            >
              <span className={`${p.font} text-lg sm:text-xl`} style={{ color: p.color }}>
                {p.wordmark}
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Categories;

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

/** Route for a category tile. */
export const categoryHref = (c: CategoryDef) =>
  `/browse?type=${c.type === 2 ? "tv" : "movie"}&genre=${encodeURIComponent(c.genre)}`;

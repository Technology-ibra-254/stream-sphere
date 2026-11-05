import type { PlexHDSearchItem } from "@/services/plexhd";

type HomepageContentCandidate =
  Pick<PlexHDSearchItem, "title"> &
  Partial<Omit<PlexHDSearchItem, "title">>;

const EXPLICIT_CONTENT = /\b(adult|porn(?:ographic)?|erotic|nudity|nude|explicit|xxx)\b/i;

const isExplicitFlag = (value: unknown) =>
  value === true ||
  value === 1 ||
  (typeof value === "string" && /^(true|yes|1)$/i.test(value.trim()));

export const isSafeForHomepage = (item: HomepageContentCandidate) => {
  if (
    item.adult !== undefined && isExplicitFlag(item.adult) ||
    item.isAdult !== undefined && isExplicitFlag(item.isAdult) ||
    item.is_adult !== undefined && isExplicitFlag(item.is_adult) ||
    item.containsNudity !== undefined && isExplicitFlag(item.containsNudity) ||
    item.contains_nudity !== undefined && isExplicitFlag(item.contains_nudity) ||
    item.explicit !== undefined && isExplicitFlag(item.explicit)
  ) {
    return false;
  }

  const searchableText = [
    item.title,
    item.description,
    item.genre,
    item.contentRating,
    ...(item.tags ?? []),
  ].filter(Boolean).join(" ");

  return !EXPLICIT_CONTENT.test(searchableText);
};

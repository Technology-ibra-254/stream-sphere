export interface ProviderDef {
  id: string;
  name: string;
  /** Wordmark rendered on the tile (kept as styled text so it stays crisp). */
  wordmark: string;
  color: string;      // brand text colour
  bg: string;         // tile background (tailwind classes)
  font: string;       // tailwind font classes for the wordmark
  /** Signature titles used to pull real catalogue results for this network. */
  titles: string[];
}

export const PROVIDERS: ProviderDef[] = [
  {
    id: "netflix",
    name: "Netflix",
    wordmark: "NETFLIX",
    color: "#E50914",
    bg: "bg-black",
    font: "font-black tracking-[0.18em]",
    titles: [
      "Stranger Things", "Wednesday", "Squid Game", "Money Heist", "The Witcher",
      "Bridgerton", "Dark", "Narcos", "Ozark", "Lupin", "Elite", "You",
      "The Crown", "Extraction", "Red Notice",
    ],
  },
  {
    id: "disney",
    name: "Disney+",
    wordmark: "Disney+",
    color: "#FFFFFF",
    bg: "bg-[#0b1440]",
    font: "font-extrabold italic tracking-tight",
    titles: [
      "The Mandalorian", "Loki", "WandaVision", "Moon Knight", "Andor",
      "Hawkeye", "Encanto", "Frozen", "Turning Red", "Soul", "Ahsoka",
      "Percy Jackson and the Olympians", "Luca",
    ],
  },
  {
    id: "prime",
    name: "Prime Video",
    wordmark: "prime video",
    color: "#00A8E1",
    bg: "bg-[#00050d]",
    font: "font-extrabold tracking-tight",
    titles: [
      "The Boys", "Reacher", "Invincible", "Fallout", "Jack Ryan",
      "The Terminal List", "The Lord of the Rings: The Rings of Power",
      "Upload", "The Marvelous Mrs. Maisel", "Citadel",
    ],
  },
  {
    id: "hbo",
    name: "HBO Max",
    wordmark: "HBO MAX",
    color: "#FFFFFF",
    bg: "bg-[#1b0b3b]",
    font: "font-black tracking-tight",
    titles: [
      "Game of Thrones", "House of the Dragon", "The Last of Us", "Euphoria",
      "Succession", "Chernobyl", "Westworld", "True Detective", "Peacemaker",
      "The White Lotus",
    ],
  },
  {
    id: "apple",
    name: "Apple TV+",
    wordmark: "Apple TV+",
    color: "#FFFFFF",
    bg: "bg-[#0a0a0a]",
    font: "font-semibold tracking-tight",
    titles: [
      "Ted Lasso", "Severance", "Foundation", "Silo", "See",
      "For All Mankind", "The Morning Show", "Slow Horses", "Invasion",
    ],
  },
  {
    id: "hulu",
    name: "Hulu",
    wordmark: "hulu",
    color: "#1CE783",
    bg: "bg-black",
    font: "font-black tracking-tight",
    titles: [
      "The Handmaid's Tale", "Only Murders in the Building", "The Bear",
      "Shogun", "The Dropout", "Nine Perfect Strangers",
    ],
  },
  {
    id: "paramount",
    name: "Paramount+",
    wordmark: "Paramount+",
    color: "#0064FF",
    bg: "bg-white",
    font: "font-black tracking-tight",
    titles: [
      "Yellowstone", "1923", "Star Trek: Strange New Worlds", "Halo",
      "Tulsa King", "Mayor of Kingstown", "Top Gun: Maverick",
    ],
  },
];

export const getProvider = (id: string | null | undefined) =>
  PROVIDERS.find((p) => p.id === id);

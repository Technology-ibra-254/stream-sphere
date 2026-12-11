import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import whosWatchingHero from "@/assets/whos-watching-hero.jpg";

export type ProfileAvatarColor = "red" | "blue" | "green" | "purple" | "amber" | "kids";

export interface WatchingProfile {
  id: string;
  name: string;
  color: ProfileAvatarColor;
  isKids?: boolean;
}

const PROFILES_STORAGE_KEY = "iblix_watching_profiles_v1";
const SELECTED_PROFILE_KEY = "iblix_selected_profile_v1";

export const DEFAULT_WATCHING_PROFILES: WatchingProfile[] = [
  { id: "person-1", name: "Person 1", color: "red" },
  { id: "person-2", name: "Person 2", color: "blue" },
  { id: "person-3", name: "Person 3", color: "green" },
  { id: "kids", name: "Kids", color: "kids", isKids: true },
];

const AVATAR_GRADIENTS: Record<Exclude<ProfileAvatarColor, "kids">, string> = {
  red: "linear-gradient(155deg, #ff2f38 0%, #e11924 55%, #b80d17 100%)",
  blue: "linear-gradient(155deg, #3ba3ff 0%, #1d82f5 55%, #0c5cc9 100%)",
  green: "linear-gradient(155deg, #48e595 0%, #27c577 55%, #169c59 100%)",
  purple: "linear-gradient(155deg, #a855f7 0%, #7e22ce 55%, #581c87 100%)",
  amber: "linear-gradient(155deg, #fbbf24 0%, #f59e0b 55%, #b45309 100%)",
};

export function loadWatchingProfiles(): WatchingProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (!raw) return DEFAULT_WATCHING_PROFILES;
    const parsed = JSON.parse(raw) as WatchingProfile[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_WATCHING_PROFILES;
  } catch {
    return DEFAULT_WATCHING_PROFILES;
  }
}

export function getSelectedWatchingProfile(): WatchingProfile | null {
  try {
    const raw = localStorage.getItem(SELECTED_PROFILE_KEY);
    return raw ? (JSON.parse(raw) as WatchingProfile) : null;
  } catch {
    return null;
  }
}

export function saveSelectedWatchingProfile(profile: WatchingProfile) {
  try {
    localStorage.setItem(SELECTED_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    /* ignore storage errors */
  }
}

/** Netflix-style smiley avatar SVG matching the iconic tilted eyes and curved smile */
export const ProfileAvatarTile = ({
  color,
  size = "lg",
}: {
  color: ProfileAvatarColor;
  size?: "sm" | "lg";
}) => {
  const radius = size === "sm" ? "rounded-[5px]" : "rounded-[14px]";

  if (color === "kids") {
    return (
      <div
        className={`relative aspect-square w-full overflow-hidden ${radius} shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center`}
        style={{
          background:
            "linear-gradient(90deg, #16a34a 0%, #4ade80 18%, #facc15 36%, #fb923c 54%, #f43f5e 72%, #c026d3 86%, #3b82f6 100%)",
        }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-black/25" />
        <span
          className={`relative z-10 font-black lowercase tracking-tight text-[#e11d48] select-none ${
            size === "sm" ? "text-[10px]" : "text-[22px] sm:text-[24px]"
          }`}
          style={{
            WebkitTextStroke: size === "sm" ? "2px #ffffff" : "5px #ffffff",
            paintOrder: "stroke fill",
            textShadow: "0 2px 6px rgba(0,0,0,0.3)",
          }}
        >
          kids
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-square w-full overflow-hidden ${radius} shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center`}
      style={{ background: AVATAR_GRADIENTS[color] }}
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-black/20" />
      <svg viewBox="0 0 100 100" className="relative z-10 h-full w-full" aria-hidden="true">
        <circle cx="24" cy="36" r="5.5" fill="#ffffff" />
        <circle cx="75" cy="35" r="4.8" fill="#ffffff" />
        <path
          d="M 43 59 Q 62 69 78 56"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

interface WhosWatchingScreenProps {
  onSelectProfile: (profile: WatchingProfile, mode?: "signin" | "signup") => void;
}

export const WhosWatchingScreen = ({ onSelectProfile }: WhosWatchingScreenProps) => {
  const [profiles, setProfiles] = useState<WatchingProfile[]>(() => loadWatchingProfiles());
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<ProfileAvatarColor>("purple");

  const handleChoose = (profile: WatchingProfile) => {
    saveSelectedWatchingProfile(profile);
    onSelectProfile(profile);
  };

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const created: WatchingProfile = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      color: newColor,
      isKids: newColor === "kids",
    };
    const next = [...profiles, created];
    setProfiles(next);
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    saveSelectedWatchingProfile(created);
    setAddOpen(false);
    setNewName("");
    onSelectProfile(created, "signup");
  };

  const colorChoices: ProfileAvatarColor[] = ["red", "blue", "green", "purple", "amber", "kids"];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="keep-dark fixed inset-0 z-[180] flex flex-col justify-between bg-black text-white overflow-y-auto overflow-x-hidden select-none"
    >
      {/* TOP: Dramatic Spotlight Artwork matching reference */}
      <div className="relative flex-1 min-h-[290px] sm:min-h-[340px] w-full flex flex-col justify-end items-center overflow-hidden bg-black">
        <div className="relative w-full max-w-[540px] h-full min-h-[290px] sm:min-h-[340px] mx-auto">
          <img
            src={whosWatchingHero}
            alt="Featured spotlight"
            className="absolute inset-0 h-full w-full object-cover object-[30%_22%] sm:object-[35%_20%]"
          />
          {/* Side dark blends for wider screens */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-black to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-black to-transparent" />
          {/* Top & bottom deep vignette fading seamlessly into #000000 */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black via-black/80 to-transparent" />

          {/* Weathered crimson spaced cinema title across the poster */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[26%] sm:bottom-[28%] z-10 flex justify-center px-4">
            <span
              className="font-serif font-black uppercase text-[20px] sm:text-[26px] tracking-[0.42em] text-transparent bg-clip-text bg-gradient-to-b from-[#e11d2e] via-[#b91c1c] to-[#7f1d1d] drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] pl-[0.42em]"
            >
              CLAYFACE
            </span>
          </div>
        </div>

        {/* Heading positioned cleanly above the curved drawer crest */}
        <h1 className="relative z-20 mb-5 sm:mb-6 text-center text-[22px] sm:text-[26px] font-bold tracking-tight text-white drop-shadow-md">
          Who’s watching?
        </h1>
      </div>

      {/* BOTTOM: Smooth curved dark charcoal profile tray */}
      <div
        className="relative z-20 w-full bg-[#161616] px-5 pt-1 pb-10 sm:pb-12"
        style={{ paddingBottom: "max(2.25rem, calc(env(safe-area-inset-bottom, 0px) + 1.75rem))" }}
      >
        {/* Convex curved top edge rising gently across the center */}
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute -top-[34px] sm:-top-[48px] left-0 w-full h-[35px] sm:h-[49px]"
        >
          <path d="M0,72 Q720,-24 1440,72 L1440,72 L0,72 Z" fill="#161616" />
        </svg>

        <div className="relative z-10 mx-auto max-w-[320px] sm:max-w-[368px]">
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-5 sm:gap-x-7 sm:gap-y-6">
            {profiles.map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => handleChoose(profile)}
                className="group flex w-[84px] sm:w-[92px] flex-col items-center gap-2 focus:outline-none"
              >
                <div className="w-full transition-transform duration-200 group-hover:scale-[1.05] group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-white rounded-[14px]">
                  <ProfileAvatarTile color={profile.color} />
                </div>
                <span className="max-w-full truncate text-[12.5px] sm:text-[13px] font-semibold text-white/95 group-hover:text-white transition-colors">
                  {profile.name}
                </span>
              </button>
            ))}

            {/* Add Profile button */}
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="group flex w-[84px] sm:w-[92px] flex-col items-center gap-2 focus:outline-none"
            >
              <div className="flex aspect-square w-full items-center justify-center rounded-[14px] bg-[#2a2a2a] border border-white/5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all duration-200 group-hover:bg-[#333333] group-hover:scale-[1.05] group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-white">
                <Plus className="h-8 w-8 text-white/90" strokeWidth={1.6} />
              </div>
              <span className="max-w-full truncate text-[12.5px] sm:text-[13px] font-semibold text-white/90 group-hover:text-white transition-colors">
                Add Profile
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Add Profile Modal */}
      <AnimatePresence>
        {addOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAddOpen(false)}
            className="fixed inset-0 z-[220] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateProfile}
              className="relative w-full max-w-[360px] rounded-xl border border-white/10 bg-[#181818] p-6 text-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close"
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <h2 className="text-xl font-bold tracking-tight">Add Profile</h2>
              <p className="mt-1 text-xs text-white/60">
                Create a profile before signing in to personalize your watch list.
              </p>

              <div className="mt-5 flex items-center gap-4">
                <div className="w-16 shrink-0">
                  <ProfileAvatarTile color={newColor} />
                </div>
                <input
                  type="text"
                  placeholder="Profile name"
                  maxLength={24}
                  autoFocus
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="h-11 flex-1 rounded-lg border border-white/15 bg-[#242424] px-3.5 text-sm font-medium text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              <div className="mt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/50">
                  Choose Avatar
                </p>
                <div className="grid grid-cols-6 gap-2">
                  {colorChoices.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewColor(color)}
                      aria-label={`Select ${color} avatar`}
                      className={`rounded-[10px] p-0.5 transition-all ${
                        newColor === color ? "ring-2 ring-white scale-105" : "opacity-75 hover:opacity-100"
                      }`}
                    >
                      <ProfileAvatarTile color={color} size="sm" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex gap-2.5">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setAddOpen(false)}
                  className="flex-1 h-11 rounded-lg border border-white/15 bg-transparent text-white hover:bg-white/10 font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 h-11 rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white font-bold"
                >
                  Continue
                </Button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default WhosWatchingScreen;

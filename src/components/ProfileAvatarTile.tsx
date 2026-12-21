import { useEffect, useState } from "react";

export type ProfileAvatarColor = "red" | "blue" | "green" | "purple" | "amber" | "kids";

export interface WatchingProfile {
  id: string;
  name: string;
  color: ProfileAvatarColor;
  isKids?: boolean;
}

export const PROFILES_STORAGE_KEY = "iblix_watching_profiles_v1";
const SELECTED_PROFILE_KEY = "iblix_selected_profile_v1";
const SELECTED_PROFILE_EVENT = "iblix:selected-profile-changed";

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
    window.dispatchEvent(new CustomEvent(SELECTED_PROFILE_EVENT, { detail: profile }));
  } catch {
    /* ignore storage errors */
  }
}

export function useSelectedWatchingProfile(): WatchingProfile | null {
  const [profile, setProfile] = useState<WatchingProfile | null>(() => getSelectedWatchingProfile());

  useEffect(() => {
    const onCustom = (e: Event) => {
      const next = (e as CustomEvent<WatchingProfile>).detail ?? getSelectedWatchingProfile();
      setProfile(next);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === SELECTED_PROFILE_KEY || e.key === null) {
        setProfile(getSelectedWatchingProfile());
      }
    };
    window.addEventListener(SELECTED_PROFILE_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SELECTED_PROFILE_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return profile;
}

/** Netflix-style smiley avatar SVG matching the iconic tilted eyes and curved smile */
export const ProfileAvatarTile = ({
  color,
  size = "lg",
}: {
  color: ProfileAvatarColor;
  size?: "xs" | "sm" | "lg";
}) => {
  const radius =
    size === "xs" ? "rounded-[4px]" : size === "sm" ? "rounded-[5px]" : "rounded-[14px]";
  const shadow = size === "xs" ? "" : "shadow-[0_8px_24px_rgba(0,0,0,0.45)]";

  if (color === "kids") {
    return (
      <div
        className={`relative aspect-square w-full overflow-hidden ${radius} ${shadow} flex items-center justify-center`}
        style={{
          background:
            "linear-gradient(90deg, #16a34a 0%, #4ade80 18%, #facc15 36%, #fb923c 54%, #f43f5e 72%, #c026d3 86%, #3b82f6 100%)",
        }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-black/25" />
        <span
          className={`relative z-10 font-black lowercase tracking-tight text-[#e11d48] select-none ${
            size === "xs"
              ? "text-[7px]"
              : size === "sm"
                ? "text-[10px]"
                : "text-[22px] sm:text-[24px]"
          }`}
          style={{
            WebkitTextStroke:
              size === "xs" ? "1.5px #ffffff" : size === "sm" ? "2px #ffffff" : "5px #ffffff",
            paintOrder: "stroke fill",
            textShadow: size === "xs" ? undefined : "0 2px 6px rgba(0,0,0,0.3)",
          }}
        >
          kids
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-square w-full overflow-hidden ${radius} ${shadow} flex items-center justify-center`}
      style={{ background: AVATAR_GRADIENTS[color] }}
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-black/20" />
      <svg viewBox="0 0 100 100" className="relative z-10 h-full w-full" aria-hidden="true">
        <circle cx="24" cy="36" r={size === "xs" ? "7" : "5.5"} fill="#ffffff" />
        <circle cx="75" cy="35" r={size === "xs" ? "6.4" : "4.8"} fill="#ffffff" />
        <path
          d="M 43 59 Q 62 69 78 56"
          fill="none"
          stroke="#ffffff"
          strokeWidth={size === "xs" ? "7.5" : "5.8"}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

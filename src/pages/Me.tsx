import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight, Crown, ListChecks, History,
  Users, PlusCircle, Heart, MessageSquare,
  MessageCircle, LogOut, User as UserIcon, Camera, Tv,
} from "lucide-react";
import SettingsGearIcon from "@/components/icons/SettingsGearIcon";
const SettingsIcon = SettingsGearIcon;
import { useAuth } from "@/contexts/AuthContext";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";
import { useProfile } from "@/hooks/use-profile";
import { useSubscription } from "@/hooks/use-subscription";
import { encodeDetail } from "@/hooks/use-plexhd";
import { toast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import PremiumStatusCard from "@/components/PremiumStatusCard";

const MenuRow = ({
  icon: Icon, label, value, onClick, tint = "bg-neutral-600",
}: {
  icon: React.ElementType;
  label: string;
  value?: string | number;
  onClick?: () => void;
  tint?: string;
}) => (
  <button
    onClick={onClick}
    className="w-full flex items-center gap-3.5 py-2.5 text-left"
  >
    <span className={`flex-shrink-0 flex items-center justify-center h-8 w-8 rounded-[8px] ${tint} shadow-sm`}>
      <Icon className="h-[17px] w-[17px] text-white" strokeWidth={2.4} />
    </span>
    <span className="flex-1 text-[15px] font-semibold text-white border-b border-white/5 pb-2.5 pt-0 flex items-center">
      <span className="flex-1">{label}</span>
      {value !== undefined && (
        <span className="text-sm text-white/60 font-medium mr-1.5">{value}</span>
      )}
      <ChevronRight className="h-4 w-4 text-white/40" />
    </span>
  </button>
);

const Me = () => {
  const { user, loading, signOut } = useAuth();
  const { items: watchlist } = useWatchlist();
  const { items: history } = useContinueWatching();
  const { profile, uploadAvatar } = useProfile();
  const { role, active: subActive } = useSubscription();
  const isPremiumActive = role === "premium" && subActive;
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    try {
      setUploading(true);
      await uploadAvatar(file);
      toast({ title: "Avatar updated" });
    } catch (err) {
      toast({ title: "Upload failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <div className="page-surface min-h-screen bg-black flex items-center justify-center">
        <LoadingSpinner size="lg" variant="white" />
      </div>
    );
  }

  const displayName = profile?.display_name || (user ? (user.email?.split("@")[0] || "User") : "Guest");
  const userId = user ? (user.id || "").replace(/-/g, "").slice(0, 12).toUpperCase() : "GUEST0000000";
  const avatarUrl = profile?.avatar_url || "";

  return (
    <div className="page-surface min-h-screen bg-neutral-900 text-white">
      <Navbar />
      <div className="pt-16 pb-32 px-5 max-w-3xl mx-auto">
        {/* Profile header */}
        <div className="flex items-center gap-4 pt-4 pb-5">
          <div className="relative">
            <button
              onClick={() => user && fileInputRef.current?.click()}
              className="w-[68px] h-[68px] rounded-full overflow-hidden flex items-center justify-center ring-[2.5px] ring-red-600 bg-neutral-900"
              aria-label="Change avatar"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
              ) : (
                <UserIcon className="h-8 w-8 text-white/60" />
              )}
              {user && !avatarUrl && (
                <span className="absolute bottom-0 right-0 h-5 w-5 rounded-full bg-red-600 flex items-center justify-center ring-2 ring-black">
                  <Camera className="h-3 w-3 text-white" />
                </span>
              )}
              {uploading && (
                <span className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <LoadingSpinner size="sm" variant="white" />
                </span>
              )}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarPick} />
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-extrabold text-white truncate">{displayName}</h1>
            <p className="text-xs text-white/50 mt-0.5 tracking-wide">ID: {userId}</p>
          </div>

          <button
            onClick={() => navigate("/settings")}
            aria-label="Settings"
            className="w-10 h-10 flex items-center justify-center text-white/70"
          >
            <SettingsIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Guest sign-in prompt */}
        {!user && (
          <div className="mb-4 rounded-2xl border border-red-600/40 bg-red-600/10 px-4 py-3.5">
            <p className="text-sm font-extrabold">You're browsing as Guest</p>
            <p className="text-[11px] text-white/60 mt-0.5">
              Sign in to sync watchlist, history and downloads across devices.
            </p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => navigate("/profile")} className="h-8 bg-red-600 hover:bg-red-700 text-white font-bold text-xs">
                Sign in
              </Button>
            </div>
          </div>
        )}

        {/* Premium status (hides for guests) */}
        <PremiumStatusCard />

        {/* GET PREMIUM banner — hidden when user already has active premium */}
        {!isPremiumActive && (
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/premium")}
            className="relative w-full mb-6 rounded-2xl overflow-hidden px-5 py-4 flex items-center gap-4 text-left shadow-lg"
            style={{
              background: "linear-gradient(90deg, #7a1a1a 0%, #b93838 30%, #d4a24a 70%, #e8c76a 100%)",
            }}
          >
            <div className="w-11 h-11 rounded-full bg-black/25 flex items-center justify-center flex-shrink-0">
              <Crown className="h-6 w-6 text-yellow-300" strokeWidth={2} />
            </div>
            <div className="flex-1">
              <p className="text-base font-black tracking-wide text-yellow-200">GET PREMIUM</p>
              <p className="text-[11px] font-medium text-white/95">No ads | 1080P quality | Multi-downloads</p>
            </div>
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-transparent" />
          </motion.button>
        )}

        {/* Continue Watching */}
        {history.filter((h) => !!h.plexDetailPath).length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-extrabold mb-3">Continue Watching</h2>
            <div className="flex gap-2.5 overflow-x-auto scrollbar-hide -mx-5 px-5">
              {history.filter((h) => !!h.plexDetailPath).slice(0, 10).map((h) => {
                const enc = encodeDetail(h.plexDetailPath!);
                const to = h.type === "tv"
                  ? `/p/watch/tv/${enc}?s=${h.season || 1}&e=${h.episode || 1}`
                  : `/p/watch/movie/${enc}`;
                const pct = h.progress && h.duration
                  ? Math.min(100, Math.max(2, (h.progress / h.duration) * 100))
                  : 0;
                return (
                  <button
                    key={`${h.type}-${h.plexDetailPath}-${h.season || 0}-${h.episode || 0}`}
                    onClick={() => navigate(to)}
                    className="flex-shrink-0 w-[120px]"
                  >
                    <div className="relative aspect-[3/4] rounded-lg overflow-hidden bg-neutral-900">
                      {h.poster_path && (
                        <img src={h.poster_path} alt={h.title} className="h-full w-full object-cover" />
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-2">
                        <p className="text-[11px] font-bold text-white truncate">{h.title}</p>
                      </div>
                      {pct > 0 && (
                        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/20">
                          <div className="h-full bg-red-600" style={{ width: `${pct}%` }} />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Menu list — iOS grouped style */}
        <div className="rounded-2xl bg-neutral-800/70 px-3.5 mb-4">
          <MenuRow icon={ListChecks} label="My List" value={watchlist.length} tint="bg-red-600" onClick={() => navigate("/me")} />
          <MenuRow icon={History} label="Watch History" tint="bg-primary" onClick={() => navigate("/me")} />
          <MenuRow icon={Tv} label="Sync to TV" tint="bg-indigo-600" onClick={() => navigate("/link")} />
        </div>


        <div className="rounded-2xl bg-neutral-800/70 px-3.5 mb-4">
          <MenuRow icon={Users} label="Community" tint="bg-blue-500" />
          <MenuRow icon={PlusCircle} label="Posts" tint="bg-emerald-600" />
          <MenuRow icon={Heart} label="My Likes" tint="bg-pink-600" />
          <MenuRow icon={MessageSquare} label="My Comments" tint="bg-purple-600" />
        </div>

        <div className="rounded-2xl bg-neutral-800/70 px-3.5">
          <MenuRow icon={SettingsIcon} label="Settings" tint="bg-neutral-500" onClick={() => navigate("/settings")} />
          <MenuRow icon={MessageCircle} label="Feedback" tint="bg-sky-600" />
        </div>

        {/* Sign out */}
        {user && (
          <button
            onClick={signOut}
            className="mt-6 w-full flex items-center justify-center gap-2 rounded-full bg-neutral-900/80 border border-white/5 py-3 text-sm font-bold text-red-500"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default Me;

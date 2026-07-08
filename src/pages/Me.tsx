import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight, Crown, BookOpen, ListChecks, History, Bell,
  Users, PlusCircle, Heart, MessageSquare, Settings as SettingsIcon,
  MessageCircle, LogOut, User as UserIcon, QrCode, Camera,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";
import { useProfile } from "@/hooks/use-profile";
import { useTrending } from "@/hooks/use-tmdb";
import { posterUrl, type Movie } from "@/lib/tmdb";
import { toast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import iblixLogo from "@/assets/iblix-logo-full.png";

const Row = ({
  icon: Icon, label, value, onClick, right,
}: {
  icon: React.ElementType; label: string; value?: string | number;
  onClick?: () => void; right?: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-accent/40 transition-colors"
  >
    <Icon className="h-5 w-5 text-muted-foreground" />
    <span className="flex-1 text-sm font-semibold text-foreground">{label}</span>
    {right ?? (
      <>
        {value !== undefined && (
          <span className="text-sm text-muted-foreground font-semibold">{value}</span>
        )}
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </>
    )}
  </button>
);

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-2xl bg-card border border-border overflow-hidden divide-y divide-border">{children}</div>
);

const Me = () => {
  const { user, loading, signOut } = useAuth();
  const { items: watchlist } = useWatchlist();
  const { items: history } = useContinueWatching();
  const { profile, uploadAvatar } = useProfile();
  const { data: trending } = useTrending();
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
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const displayName = profile?.display_name || (user ? (user.email?.split("@")[0] || "User") : "Guest");
  const userId = user ? (user.id || "").replace(/-/g, "").slice(0, 12).toUpperCase() : "GUEST";
  const avatarUrl = profile?.avatar_url || "";

  // Build a collage of posters for the hero background
  const collage: Movie[] = ((trending?.results as Movie[] | undefined) || []).slice(0, 12);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-16 pb-28">
        {/* Hero with movie-card collage background */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 grid grid-cols-4 sm:grid-cols-6 gap-1.5 p-1.5 opacity-40">
            {collage.map((m, i) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03, duration: 0.5 }}
                className="aspect-[2/3] rounded-md overflow-hidden bg-secondary"
              >
                <img
                  src={posterUrl(m.poster_path, "w300")}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </motion.div>
            ))}
          </div>
          {/* Gradient overlays for legibility */}
          <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/40" />

          {/* Foreground content */}
          <div className="relative px-4 sm:px-6 max-w-3xl mx-auto">
            <div className="flex items-start justify-between pt-8 pb-6">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <button
                    onClick={() => user && fileInputRef.current?.click()}
                    className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden ring-4 ring-background shadow-2xl shadow-primary/30 relative"
                    aria-label="Change avatar"
                  >
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                    ) : (
                      <UserIcon className="h-9 w-9 text-primary" />
                    )}
                    {user && (
                      <span className="absolute bottom-0 right-0 h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center ring-2 ring-background">
                        <Camera className="h-3 w-3" />
                      </span>
                    )}
                    {uploading && (
                      <span className="absolute inset-0 bg-background/60 flex items-center justify-center">
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      </span>
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarPick}
                  />
                </div>
                <div>
                  <button
                    onClick={() => navigate("/settings")}
                    className="flex items-center gap-1 text-foreground font-extrabold text-xl drop-shadow"
                  >
                    {displayName} <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                  <span className="inline-block mt-1 text-[11px] font-semibold text-muted-foreground bg-background/70 backdrop-blur px-2 py-0.5 rounded-md">
                    ID: {userId}
                  </span>
                </div>
              </div>
              <button
                aria-label="Scan"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent bg-background/40 backdrop-blur"
              >
                <QrCode className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-6 max-w-3xl mx-auto">


        {/* Guest banner — invite to create account, but nothing is blocked */}
        {!user && (
          <div className="mb-3 rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3.5">
            <p className="text-sm font-extrabold text-foreground">You're browsing as Guest</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Nothing gets saved to your account until you sign up. Create one anytime — it takes seconds.
            </p>
            <div className="mt-2 flex gap-2">
              <Button
                size="sm"
                onClick={() => navigate("/profile")}
                className="h-8 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs"
              >
                Create account
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate("/profile")}
                className="h-8 font-bold text-xs"
              >
                Sign in
              </Button>
            </div>
          </div>
        )}

        {/* Premium banner */}
        <motion.button
          whileTap={{ scale: 0.99 }}
          className="w-full mb-3 rounded-2xl border border-border bg-card px-4 py-3.5 flex items-center gap-3 text-left"
        >
          <Crown className="h-5 w-5 text-yellow-500" />
          <div className="flex-1">
            <p className="text-sm font-extrabold text-foreground">Get Premium</p>
            <p className="text-[11px] text-muted-foreground">No ads · 1080P quality · Multi-downloads</p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </motion.button>

        {/* Hot novels-ish placeholder */}
        <div className="mb-3 rounded-2xl border border-border bg-card px-4 py-3.5 flex items-center gap-3">
          <BookOpen className="h-5 w-5 text-primary" />
          <div className="flex-1">
            <p className="text-sm font-extrabold text-foreground">Discover</p>
            <p className="text-[11px] text-muted-foreground">New releases · Trending · Daily updates</p>
          </div>
          <button
            onClick={() => navigate("/browse")}
            className="text-xs font-bold bg-secondary text-foreground px-3 py-1.5 rounded-md"
          >
            Explore
          </button>
        </div>

        {/* List / History / Messages */}
        <div className="mb-3">
          <Card>
            <Row icon={ListChecks} label="My List" value={watchlist.length} onClick={() => navigate("/profile?tab=watchlist")} />

            <div>
              <button
                onClick={() => navigate("/profile?tab=history")}
                className="w-full flex items-center gap-3 px-4 py-3 text-left"
              >
                <History className="h-5 w-5 text-muted-foreground" />
                <span className="flex-1 text-sm font-semibold text-foreground">Watch History</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
              {history.length > 0 && (
                <div className="px-3 pb-3 flex gap-2 overflow-x-auto scrollbar-hide">
                  {history.slice(0, 8).map((h) => {
                    const to =
                      h.type === "tv"
                        ? `/watch/tv/${h.id}?s=${h.season || 1}&e=${h.episode || 1}`
                        : `/watch/movie/${h.id}`;
                    const pct =
                      h.progress && h.duration
                        ? Math.min(100, Math.max(2, (h.progress / h.duration) * 100))
                        : 0;
                    return (
                      <button
                        key={`${h.type}-${h.id}`}
                        onClick={() => navigate(to)}
                        className="flex-shrink-0 w-24"
                      >
                        <div className="relative aspect-video rounded-md overflow-hidden bg-secondary">
                          {h.poster_path && (
                            <img src={posterUrl(h.poster_path, "w300")} alt={h.title} className="h-full w-full object-cover" />
                          )}
                          {pct > 0 && (
                            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/20">
                              <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                            </div>
                          )}
                        </div>
                        <p className="text-[10px] text-foreground truncate mt-1">{h.title}</p>
                        {h.type === "tv" && h.season && h.episode && (
                          <p className="text-[9px] text-muted-foreground">S{h.season} E{h.episode}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <Row icon={Bell} label="Messages" />
          </Card>
        </div>

        {/* Community */}
        <div className="mb-3">
          <Card>
            <Row icon={Users} label="Community" value={0} />
            <Row icon={PlusCircle} label="Posts" value={0} />
            <Row icon={Heart} label="My Likes" value={watchlist.length} />
            <Row icon={MessageSquare} label="My Comments" value={0} />
          </Card>
        </div>

        {/* Settings */}
        <div className="mb-3">
          <Card>
            <Row icon={SettingsIcon} label="Settings" onClick={() => navigate("/settings")} />
            <Row icon={MessageCircle} label="Feedback" />
          </Card>
        </div>

        {user && (
          <button
            onClick={signOut}
            className="w-full mt-4 rounded-2xl border border-border bg-card px-4 py-3.5 flex items-center justify-center gap-2 text-sm font-bold text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        )}
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Me;

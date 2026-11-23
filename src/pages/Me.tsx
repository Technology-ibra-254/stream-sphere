import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight, Crown, ListChecks, History,
  Download, LogOut, User as UserIcon, Camera, Tv,
  MessageCircle, HelpCircle, Coins,
} from "lucide-react";
import SettingsGearIcon from "@/components/icons/SettingsGearIcon";
const SettingsIcon = SettingsGearIcon;
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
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
import meBackdrop from "@/assets/me-backdrop.jpg";
import NetflixGallery, { entryFromItem } from "@/components/NetflixGallery";
import { userErrorMessage } from "@/lib/user-error";




/** Netflix-style flat row: plain icon, label, chevron, hairline divider */
const NetflixRow = ({
  icon: Icon, label, value, onClick,
}: {
  icon: React.ElementType;
  label: string;
  value?: string | number;
  onClick?: () => void;
}) => (
  <button
    onClick={onClick}
    className="w-full flex items-center gap-4 px-1 py-4 text-left active:bg-secondary transition-colors"
  >
    <Icon className="h-[22px] w-[22px] text-foreground/80 flex-shrink-0" strokeWidth={1.8} />
    <span className="flex-1 text-[15px] text-foreground font-semibold">{label}</span>
    {value !== undefined && (
      <span className="text-[13px] text-muted-foreground">{value}</span>
    )}
    <ChevronRight className="h-4 w-4 text-muted-foreground" />
  </button>
);

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="text-reveal-wipe text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1 mt-7 px-1">
    {children}
  </p>
);

const Me = () => {
  const { user, loading, signOut } = useAuth();
  const { t } = useLanguage();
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
      toast({ title: "Unable to update avatar", description: userErrorMessage(err), variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <div className="page-surface min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" variant="primary" />
      </div>
    );
  }

  const displayName = profile?.display_name || (user ? (user.email?.split("@")[0] || "User") : "Guest");
  const avatarUrl = profile?.avatar_url || "";
  const cw = history.filter((h) => !!h.plexDetailPath);

  return (
    <div className="me-page page-surface min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="pt-16 pb-32 max-w-3xl mx-auto">
        {/* ---- Netflix profile header with background card ---- */}
        <div className="relative px-5 pt-6 pb-2 overflow-hidden">
          {/* Background card: people watching movies on TV */}
          <div className="me-profile-card absolute inset-x-4 -top-10 bottom-0 rounded-[3px] overflow-hidden bg-card border border-border pointer-events-none" aria-hidden="true">
            <img
              src={meBackdrop}
              alt=""
              aria-hidden="true"
              loading="lazy"
              width={1024}
              height={1024}
              className="me-profile-art absolute inset-0 h-full w-full object-cover opacity-60"
            />
            {/* Cinematic overlays to keep the profile readable */}
            <div className="me-profile-overlay absolute inset-0 bg-gradient-to-b from-black/40 via-neutral-900/55 to-black/90" />
            <div className="me-profile-overlay absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 h-48 w-72 rounded-full bg-primary/10 blur-3xl" />
          </div>

          <div className="relative flex flex-row items-center text-left gap-4">


          <div className="relative">
            <button
              onClick={() => user && fileInputRef.current?.click()}
              className="w-[92px] h-[92px] rounded-full overflow-hidden flex items-center justify-center bg-secondary border border-border"
              aria-label="Change avatar"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
              ) : (
                <UserIcon className="h-10 w-10 text-muted-foreground" />
              )}
              {uploading && (
                <span className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <LoadingSpinner size="sm" variant="white" />
                </span>
              )}
            </button>
            {user && (
              <span className="pointer-events-none absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-primary flex items-center justify-center ring-2 ring-black">
                <Camera className="h-3.5 w-3.5 text-white" />
              </span>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarPick} />
          </div>

          <div className="flex flex-col justify-center items-start min-w-0">
            <h1 className="text-[20px] font-bold tracking-tight truncate max-w-full">{displayName}</h1>
            {isPremiumActive && (
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-[3px] bg-primary px-2 py-0.5 text-[10px] font-black uppercase tracking-widest">
                <Crown className="h-3 w-3" /> Premium
              </span>
            )}

            <button
              onClick={() => navigate("/settings")}
              className="mt-3 rounded-[3px] border border-border px-4 py-1.5 text-[13px] font-medium text-foreground hover:bg-secondary transition-colors"
            >
              Manage Profile
            </button>
          </div>
          </div>
        </div>


        {/* Guest sign-in prompt */}
        {!user && (
          <div className="mx-5 mt-5 rounded-[3px] border border-border bg-card px-4 py-4">
            <p className="text-sm font-bold">{t("me.guest")}</p>
            <p className="text-[12px] text-muted-foreground mt-1 leading-snug">
              {t("me.guestDesc")}
            </p>
            <Button
              size="sm"
              onClick={() => navigate("/profile")}
              className="mt-3 h-9 w-full rounded-[3px] bg-primary hover:bg-primary/90 text-white font-bold text-[13px]"
            >
              {t("me.signIn")}
            </Button>
          </div>
        )}

        <div className="px-5 mt-5">
          <PremiumStatusCard />
        </div>

        {user && (
          <button
            onClick={() => navigate("/rewards")}
            className="card-cinematic-lift mx-5 mt-5 w-[calc(100%-2.5rem)] flex items-center gap-3 rounded-[3px] border border-amber-400/30 bg-amber-400/10 px-4 py-3.5 text-left active:opacity-90 transition-colors hover:bg-amber-400/15"
          >
            <Coins className="h-5 w-5 text-amber-500 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-[14px] font-bold leading-tight text-foreground">Coins & Invites</p>
              <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">Earn coins, invite friends & redeem rewards</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        )}

        {/* Get premium — flat Netflix bar */}
        {!user && (
          <button
            onClick={() => navigate("/premium")}
            className="mx-5 mt-1 w-[calc(100%-2.5rem)] flex items-center gap-3 rounded-[3px] bg-primary px-4 py-3.5 text-left active:opacity-90"
          >
            <Crown className="h-5 w-5 text-white flex-shrink-0" />
            <div className="flex-1">
              <p className="text-[14px] font-bold leading-tight">{t("me.getPremium")}</p>
              <p className="text-[11px] text-white/80 leading-tight mt-0.5">{t("me.premiumPerks")}</p>
            </div>
            <ChevronRight className="h-4 w-4 text-white/80" />
          </button>
        )}

        {/* ---- My List ---- */}
        <NetflixGallery
          title={t("me.myList")}
          entries={watchlist.slice(0, 20).map((h) =>
            entryFromItem(h, () => {
              const enc = h.plexDetailPath ? encodeDetail(h.plexDetailPath) : null;
              if (!enc) return;
              navigate(
                h.type === "tv"
                  ? `/p/watch/tv/${enc}?s=${h.season || 1}&e=${h.episode || 1}`
                  : `/p/watch/movie/${enc}`,
              );
            }),
          )}
        />

        {/* ---- Watch History ---- */}
        <NetflixGallery
          title={t("me.continueWatching")}
          entries={cw.slice(0, 20).map((h) =>
            entryFromItem(
              h,
              () => {
                const enc = encodeDetail(h.plexDetailPath!);
                navigate(
                  h.type === "tv"
                    ? `/p/watch/tv/${enc}?s=${h.season || 1}&e=${h.episode || 1}`
                    : `/p/watch/movie/${enc}`,
                );
              },
              { showProgress: true },
            ),
          )}
        />


        {/* ---- Menu ---- */}
        <div className="px-5">
          <SectionLabel>{t("me.library")}</SectionLabel>
          <div className="divide-y divide-border border-y border-border">
            <NetflixRow icon={ListChecks} label={t("me.myList")} value={watchlist.length} onClick={() => navigate("/browse?list=mine")} />
            <NetflixRow icon={History} label={t("me.watchHistory")} value={cw.length} onClick={() => navigate("/browse?list=history")} />
            <NetflixRow icon={Download} label={t("downloads.title")} onClick={() => navigate("/downloads")} />
            <NetflixRow icon={Tv} label={t("me.syncTv")} onClick={() => navigate("/link")} />
          </div>

          <SectionLabel>{t("me.account")}</SectionLabel>
          <div className="divide-y divide-border border-y border-border">
            <NetflixRow icon={Coins} label="Coins & Invites" onClick={() => navigate("/rewards")} />
            <NetflixRow icon={Crown} label="Membership & Billing" onClick={() => navigate("/premium")} />
            <NetflixRow icon={SettingsIcon} label="App Settings" onClick={() => navigate("/settings")} />
          </div>

          <SectionLabel>{t("settings.section.support")}</SectionLabel>
          <div className="divide-y divide-border border-y border-border">
            <NetflixRow icon={HelpCircle} label="Help Centre" onClick={() => navigate("/about")} />
            <NetflixRow icon={MessageCircle} label="Send Feedback" onClick={() => navigate("/about")} />
          </div>

          {user && (
            <button
              onClick={signOut}
              className="mt-8 w-full flex items-center justify-center gap-2 rounded-[3px] border border-border py-3 text-[14px] font-bold text-foreground hover:bg-secondary transition-colors"
            >
              <LogOut className="h-4 w-4" /> Sign Out of iBlix
            </button>
          )}

          <p className="mt-6 text-center text-[11px] text-muted-foreground/50">iBlix</p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Me;

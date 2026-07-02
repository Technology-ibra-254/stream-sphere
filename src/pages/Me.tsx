import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight, Crown, BookOpen, ListChecks, History, Bell,
  Users, PlusCircle, Heart, MessageSquare, Settings as SettingsIcon,
  MessageCircle, LogOut, User as UserIcon, QrCode,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";
import { posterUrl } from "@/lib/tmdb";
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
  const { user, loading, signInWithEmail, signUpWithEmail, signOut } = useAuth();
  const { items: watchlist } = useWatchlist();
  const { items: history } = useContinueWatching();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setAuthLoading(true);
    const fn = isSignUp ? signUpWithEmail : signInWithEmail;
    const { error } = await fn(email, password);
    if (error) setError(error.message);
    setAuthLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-20 pb-28 px-4 max-w-md mx-auto">
          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center mx-auto mb-4 overflow-hidden shadow-lg">
              <img src={iblixLogo} alt="iBlix" className="w-14 h-14 object-contain" />
            </div>
            <h1 className="text-2xl font-extrabold text-foreground mb-2">Sign in to iBlix</h1>
            <p className="text-sm text-muted-foreground">Sync your list, history and downloads.</p>
          </div>
          <form onSubmit={handleEmailAuth} className="space-y-3">
            <input
              type="email" placeholder="Email" value={email}
              onChange={(e) => setEmail(e.target.value)} required
              className="w-full h-12 rounded-xl border border-border bg-card px-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="password" placeholder="Password" value={password}
              onChange={(e) => setPassword(e.target.value)} required minLength={6}
              className="w-full h-12 rounded-xl border border-border bg-card px-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
            <Button type="submit" disabled={authLoading} className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold">
              {authLoading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
            </Button>
            <button
              type="button"
              onClick={() => { setIsSignUp(!isSignUp); setError(""); }}
              className="w-full text-sm text-muted-foreground hover:text-foreground text-center"
            >
              {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
            </button>
          </form>
        </div>
        <BottomNav />
      </div>
    );
  }

  const displayName = user.email?.split("@")[0] || "User";
  const userId = (user.id || "").replace(/-/g, "").slice(0, 12).toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-16 pb-28 px-4 sm:px-6 max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between pt-4 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden">
              <UserIcon className="h-7 w-7 text-primary" />
            </div>
            <div>
              <button
                onClick={() => navigate("/settings")}
                className="flex items-center gap-1 text-foreground font-extrabold text-lg"
              >
                {displayName} <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
              <span className="inline-block mt-1 text-[11px] font-semibold text-muted-foreground bg-secondary px-2 py-0.5 rounded-md">
                ID: {userId}
              </span>
            </div>
          </div>
          <button
            aria-label="Scan"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent"
          >
            <QrCode className="h-5 w-5" />
          </button>
        </div>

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
                  {history.slice(0, 8).map((h) => (
                    <button
                      key={`${h.type}-${h.id}`}
                      onClick={() => navigate(h.type === "tv" ? `/series/${h.id}` : `/movie/${h.id}`)}
                      className="flex-shrink-0 w-24"
                    >
                      <div className="aspect-video rounded-md overflow-hidden bg-secondary">
                        {h.poster_path && (
                          <img src={posterUrl(h.poster_path, "w300")} alt={h.title} className="h-full w-full object-cover" />
                        )}
                      </div>
                      <p className="text-[10px] text-foreground truncate mt-1">{h.title}</p>
                    </button>
                  ))}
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

        <button
          onClick={signOut}
          className="w-full mt-4 rounded-2xl border border-border bg-card px-4 py-3.5 flex items-center justify-center gap-2 text-sm font-bold text-destructive hover:bg-destructive/10"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
      <BottomNav />
    </div>
  );
};

export default Me;

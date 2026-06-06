import { useState } from "react";
import { motion } from "framer-motion";
import { LogOut, User, Heart, Clock, Download, Settings, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";
import { posterUrl } from "@/lib/tmdb";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";

import { Button } from "@/components/ui/button";
import iblixLogo from "@/assets/iblix-logo-full.png";

const Profile = () => {
  const { user, loading, signInWithEmail, signUpWithEmail, signOut } = useAuth();
  const { items: watchlist } = useWatchlist();
  const { items: continueWatching } = useContinueWatching();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"watchlist" | "history" | "downloads">("watchlist");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setAuthLoading(true);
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

  // Not signed in
  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-20 pb-24 px-4 max-w-md mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center mx-auto mb-4 overflow-hidden shadow-lg">
              <img src={iblixLogo} alt="iBlix" className="w-14 h-14 object-contain" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Sign in to iBlix</h1>
            <p className="text-sm text-muted-foreground">
              Save your watchlist, downloads, and bookmarks across devices
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-4"
          >
            <form onSubmit={handleEmailAuth} className="space-y-3">
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-12 rounded-xl border border-border bg-card px-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full h-12 rounded-xl border border-border bg-card px-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              {error && <p className="text-xs text-destructive">{error}</p>}
              <Button type="submit" disabled={authLoading} className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                {authLoading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
              </Button>
            </form>

            <button
              onClick={() => { setIsSignUp(!isSignUp); setError(""); }}
              className="w-full text-sm text-muted-foreground hover:text-foreground text-center"
            >
              {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
            </button>
          </motion.div>
        </div>
        <BottomNav />
      </div>
    );
  }

  // Signed in
  const displayItems = tab === "watchlist" ? watchlist : tab === "history" ? continueWatching : [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">{user.email}</h1>
              <p className="text-sm text-muted-foreground">iBlix Member</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              onClick={() => navigate("/settings")}
              className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:bg-accent transition-colors"
            >
              <Settings className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Settings</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto" />
            </button>
            <button
              onClick={signOut}
              className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Sign Out</span>
            </button>
          </div>
        </motion.div>

        <div className="flex gap-1 bg-secondary rounded-xl p-1 mb-6">
          {([
            { key: "watchlist", icon: Heart, label: "Watchlist" },
            { key: "history", icon: Clock, label: "History" },
            { key: "downloads", icon: Download, label: "Downloads" },
          ] as const).map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                tab === t.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>

        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {tab === "downloads" ? (
            <div className="text-center py-16">
              <Download className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">Your saved downloads will appear here</p>
              <p className="text-xs text-muted-foreground mt-1">Download movies from the player page</p>
            </div>
          ) : displayItems.length === 0 ? (
            <div className="text-center py-16">
              {tab === "watchlist" ? (
                <Heart className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              ) : (
                <Clock className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              )}
              <p className="text-muted-foreground">
                {tab === "watchlist" ? "Your watchlist is empty" : "No watch history yet"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {displayItems.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  onClick={() => navigate(item.type === "tv" ? `/series/${item.id}` : `/movie/${item.id}`)}
                  className="cursor-pointer group"
                >
                  <div className="aspect-[2/3] rounded-lg overflow-hidden bg-secondary">
                    <img
                      src={posterUrl(item.poster_path)}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 truncate group-hover:text-foreground transition-colors">
                    {item.title}
                  </p>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
      
      <BottomNav />
    </div>
  );
};

export default Profile;

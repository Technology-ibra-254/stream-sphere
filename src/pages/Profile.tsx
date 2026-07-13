import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LogOut, User as UserIcon, Heart, Clock, Download, Settings, ChevronRight, Camera, Apple, Eye, EyeOff, ArrowLeft, Mail, KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast as sonner } from "sonner";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";
import { useProfile } from "@/hooks/use-profile";
import { posterUrl } from "@/lib/tmdb";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" className="h-5 w-5">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 5.9 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.9 19 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C34 5.9 29.3 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.4-7.2 2.4-5.3 0-9.7-3.4-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.1 5.6l6.2 5.2C41 34.2 44 29.6 44 24c0-1.3-.1-2.4-.4-3.5z"/>
  </svg>
);

type AuthView = "signin" | "signup" | "forgot-request" | "forgot-verify";

const Profile = () => {
  const { user, loading, signInWithEmail, signUpWithEmail, signOut } = useAuth();
  const { profile, uploadAvatar } = useProfile();
  const { items: watchlist } = useWatchlist();
  const { items: continueWatching } = useContinueWatching();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"watchlist" | "history" | "downloads">("watchlist");
  const [view, setView] = useState<AuthView>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const passwordChecks = {
    length: password.length >= 7,
    lower: /[a-z]/.test(password),
    upper: /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const passwordValid = Object.values(passwordChecks).every(Boolean);
  const passwordsMatch = password === confirmPassword && confirmPassword.length > 0;
  const fileRef = useRef<HTMLInputElement>(null);

  const isSignUp = view === "signup";

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setInfo(""); setAuthLoading(true);
    if (isSignUp) {
      if (!passwordValid) {
        setError("Password does not meet all requirements.");
        setAuthLoading(false);
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        setAuthLoading(false);
        return;
      }
    }
    const fn = isSignUp ? signUpWithEmail : signInWithEmail;
    const { error } = await fn(email, password);
    if (error) setError(error.message);
    setAuthLoading(false);
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setInfo(""); setAuthLoading(true);
    // Supabase sends a recovery email whose body includes a 6-digit code
    // (the `{{ .Token }}` variable). The default Lovable auth email also
    // contains a link; users only need to copy the numeric code shown.
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setAuthLoading(false);
    if (error) { setError(error.message); return; }
    setInfo("We sent a 6-digit code to your email. Paste it below to continue.");
    setView("forgot-verify");
  };

  const handleForgotVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setInfo(""); setAuthLoading(true);
    const code = otp.replace(/\s+/g, "");
    const { error: verifyErr } = await supabase.auth.verifyOtp({
      email, token: code, type: "recovery",
    });
    if (verifyErr) {
      setAuthLoading(false);
      setError("That code didn't match. Double-check the email and try again.");
      return;
    }
    const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
    setAuthLoading(false);
    if (updateErr) { setError(updateErr.message); return; }
    sonner.success("Password updated — you're signed in.");
  };

  const onAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadAvatar(file);
      toast({ title: "Profile picture updated" });
    } catch (err) {
      toast({ title: "Upload failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" variant="primary" />
      </div>
    );
  }

  if (!user) {
    const googleUnavailable = () => {
      sonner("Sign up with Google is coming soon.", {
        description: "For now, please use email and password below.",
      });
    };

    return (
      <div className="relative min-h-screen bg-black text-foreground overflow-hidden">
        {/* Red radial gradient rising from the bottom-left corner, fading to black */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(90% 70% at 8% 108%, hsl(0 85% 50% / 0.85) 0%, hsl(0 80% 38% / 0.55) 22%, hsl(0 70% 22% / 0.28) 48%, transparent 72%)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 50% at 100% 108%, hsl(0 90% 55% / 0.30) 0%, transparent 65%)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.6)_100%)]" />
        <div className="relative pt-6 pb-24 px-5 max-w-md mx-auto">
          <button onClick={() => navigate(-1)} className="text-white/70 text-sm mb-6">✕</button>

          <AnimatePresence mode="wait">
            {(view === "signin" || view === "signup") && (
              <motion.div key="auth" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <div className="flex flex-col items-center mb-8">
                  <span className="logo-red text-4xl font-black tracking-tight leading-none">iBlix</span>
                  <span className="text-white/60 text-[10px] font-bold tracking-wide leading-none mt-1">movie streams</span>
                </div>
                <h1 className="text-3xl font-extrabold text-white text-center">
                  {isSignUp ? "Create Account" : "Welcome Back"}
                </h1>
                <p className="text-xs text-white/60 text-center mt-2 mb-6">
                  By clicking an option, you agree to our <span className="text-white">Terms of Service</span> and <span className="text-white">Privacy Policy</span>
                </p>

                <div className="space-y-3">
                  <Button
                    onClick={googleUnavailable}
                    className="w-full h-12 bg-blue-600 text-white font-bold gap-3 opacity-40 cursor-not-allowed hover:bg-blue-600"
                  >
                    <GoogleIcon /> CONTINUE WITH GOOGLE
                  </Button>
                  <p className="text-[11px] text-white/40 text-center -mt-1">
                    Sign up with Google is coming soon
                  </p>
                  <Button disabled aria-disabled className="w-full h-12 bg-white text-black font-bold gap-3 opacity-40 cursor-not-allowed">
                    <Apple className="h-5 w-5 fill-current" /> CONTINUE WITH APPLE
                  </Button>

                  <div className="pt-2 pb-1 text-center text-xs text-white/50 uppercase tracking-widest">or</div>

                  <form onSubmit={handleEmailAuth} className="space-y-3">
                    <input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-12 rounded-lg bg-neutral-900 border border-neutral-800 px-4 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-600" />

                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="Password"
                        required
                        minLength={7}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full h-12 rounded-lg bg-neutral-900 border border-neutral-800 px-4 pr-12 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-white/60 hover:text-white hover:bg-white/5"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {isSignUp && (
                      <>
                        <div className="relative">
                          <input
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder="Confirm password"
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full h-12 rounded-lg bg-neutral-900 border border-neutral-800 px-4 pr-12 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-600"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-white/60 hover:text-white hover:bg-white/5"
                          >
                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>

                        <div className="rounded-lg bg-neutral-900/60 border border-neutral-800 p-3 space-y-1.5">
                          <p className="text-[11px] font-bold text-white/70 uppercase tracking-wider whitespace-nowrap">Password requirements</p>
                          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                            {[
                              { label: "At least 7 characters", ok: passwordChecks.length },
                              { label: "One lowercase letter", ok: passwordChecks.lower },
                              { label: "One uppercase letter", ok: passwordChecks.upper },
                              { label: "One number", ok: passwordChecks.number },
                              { label: "One special character", ok: passwordChecks.special },
                            ].map((req) => (
                              <div key={req.label} className="flex items-center gap-1.5 text-[11px] text-white/60">
                                <span className={`h-1.5 w-1.5 rounded-full ${req.ok ? "bg-emerald-400" : "bg-white/30"}`} />
                                <span className={req.ok ? "text-white/90" : ""}>{req.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {error && <p className="text-xs text-red-500">{error}</p>}
                    <Button type="submit" disabled={authLoading} className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-extrabold">
                      {authLoading ? "Please wait..." : isSignUp ? "CREATE AN ACCOUNT" : "SIGN IN"}
                    </Button>
                  </form>

                  {!isSignUp && (
                    <button
                      onClick={() => { setView("forgot-request"); setError(""); setInfo(""); }}
                      className="w-full text-sm text-white/70 hover:text-white text-center"
                    >
                      Forgot password?
                    </button>
                  )}

                  <button
                    onClick={() => { setView(isSignUp ? "signin" : "signup"); setError(""); setPassword(""); setConfirmPassword(""); }}
                    className="w-full text-sm text-white/70 hover:text-white text-center"
                  >
                    {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
                  </button>
                  <button onClick={() => navigate("/")} className="w-full text-xs text-white/50 hover:text-white/80 text-center mt-2">
                    Skip for now
                  </button>
                </div>
              </motion.div>
            )}

            {view === "forgot-request" && (
              <motion.div key="forgot-request" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <button onClick={() => { setView("signin"); setError(""); setInfo(""); }} className="inline-flex items-center gap-1.5 text-white/60 hover:text-white text-xs mb-4">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
                </button>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-600/15 ring-8 ring-red-600/5">
                  <Mail className="h-6 w-6 text-red-500" />
                </div>
                <h1 className="text-2xl font-extrabold text-white text-center">Reset your password</h1>
                <p className="text-xs text-white/60 text-center mt-2 mb-6">
                  Enter your email and we'll send you a 6-digit code to reset your password.
                </p>
                <form onSubmit={handleForgotRequest} className="space-y-3">
                  <input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-12 rounded-lg bg-neutral-900 border border-neutral-800 px-4 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-600" />
                  {error && <p className="text-xs text-red-500">{error}</p>}
                  <Button type="submit" disabled={authLoading} className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-extrabold">
                    {authLoading ? "Sending..." : "SEND CODE"}
                  </Button>
                </form>
              </motion.div>
            )}

            {view === "forgot-verify" && (
              <motion.div key="forgot-verify" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <button onClick={() => { setView("forgot-request"); setError(""); }} className="inline-flex items-center gap-1.5 text-white/60 hover:text-white text-xs mb-4">
                  <ArrowLeft className="h-3.5 w-3.5" /> Change email
                </button>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-600/15 ring-8 ring-red-600/5">
                  <KeyRound className="h-6 w-6 text-red-500" />
                </div>
                <h1 className="text-2xl font-extrabold text-white text-center">Enter your code</h1>
                <p className="text-xs text-white/60 text-center mt-2 mb-1">
                  Paste the 6-digit code we sent to
                </p>
                <p className="text-xs text-white text-center font-bold mb-5">{email}</p>
                <form onSubmit={handleForgotVerify} className="space-y-3">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="123456"
                    required
                    maxLength={10}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full h-14 rounded-lg bg-neutral-900 border border-neutral-800 px-4 text-white text-center tracking-[0.6em] font-black text-xl placeholder:text-white/25 placeholder:tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-red-600"
                  />

                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      placeholder="New password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full h-12 rounded-lg bg-neutral-900 border border-neutral-800 px-4 pr-12 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label={showNewPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-white/60 hover:text-white hover:bg-white/5"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {info && <p className="text-xs text-emerald-400">{info}</p>}
                  {error && <p className="text-xs text-red-500">{error}</p>}
                  <Button type="submit" disabled={authLoading} className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-extrabold">
                    {authLoading ? "Verifying..." : "RESET PASSWORD"}
                  </Button>

                  <button
                    type="button"
                    onClick={() => { setView("forgot-request"); setOtp(""); setNewPassword(""); }}
                    className="w-full text-xs text-white/60 hover:text-white text-center"
                  >
                    Didn't get a code? Send another
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  const displayItems = tab === "watchlist" ? watchlist : tab === "history" ? continueWatching : [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-4 mb-6">
            <button onClick={() => fileRef.current?.click()} className="relative w-16 h-16 rounded-full bg-primary/20 overflow-hidden flex items-center justify-center group">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="h-8 w-8 text-primary" />
              )}
              <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <Camera className="h-5 w-5 text-white" />
              </span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={onAvatarPick} className="hidden" />
            <div>
              <h1 className="text-xl font-bold text-foreground">{profile?.display_name || user.email}</h1>
              <p className="text-sm text-muted-foreground">iBlix Member</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-6">
            <button onClick={() => navigate("/settings")} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:bg-accent transition-colors">
              <Settings className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Settings</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto" />
            </button>
            <button onClick={signOut} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:bg-destructive/10 transition-colors">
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
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                tab === t.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}>
              <t.icon className="h-4 w-4" />{t.label}
            </button>
          ))}
        </div>

        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          {tab === "downloads" ? (
            <div className="text-center py-16">
              <Download className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">Your saved downloads will appear here</p>
            </div>
          ) : displayItems.length === 0 ? (
            <div className="text-center py-16">
              {tab === "watchlist" ? <Heart className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" /> : <Clock className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />}
              <p className="text-muted-foreground">{tab === "watchlist" ? "Your watchlist is empty" : "No watch history yet"}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {displayItems.map((item) => (
                <div key={`${item.type}-${item.id}`} onClick={() => navigate(item.type === "tv" ? `/series/${item.id}` : `/movie/${item.id}`)} className="cursor-pointer group">
                  <div className="aspect-[2/3] rounded-lg overflow-hidden bg-secondary">
                    <img src={posterUrl(item.poster_path)} alt={item.title} loading="lazy" className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 truncate group-hover:text-foreground transition-colors">{item.title}</p>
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

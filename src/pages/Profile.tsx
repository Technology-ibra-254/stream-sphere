import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Apple, Eye, EyeOff, ArrowLeft, Mail, KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast as sonner } from "sonner";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { authErrorMessage, userErrorMessage } from "@/lib/user-error";
import { useInstalledApp, detectInstalledApp } from "@/hooks/use-installed-app";
import { OnboardingScreen, shouldShowOnboarding } from "@/components/OnboardingScreen";
import WhosWatchingScreen, {
  ProfileAvatarTile,
  getSelectedWatchingProfile,
  type WatchingProfile,
} from "@/components/WhosWatchingScreen";
import authBackdrop from "@/assets/me-backdrop.jpg";
import iblixLogo from "@/assets/iblix-logo-new.png";
import { storePendingReferralCode } from "@/lib/referral";
import { usePlexTrending } from "@/hooks/use-plexhd";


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
  const { user, loading, signInWithEmail, signUpWithEmail, signInWithGoogle, signInWithApple } = useAuth();
  const navigate = useNavigate();
  const referralCode = typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("ref")
    : null;

  useEffect(() => {
    storePendingReferralCode(referralCode);
  }, [referralCode]);

  // Website mode shows the onboarding slides here — right before sign-up —
  // instead of on the home page (installed apps keep it at launch).
  const isInstalledApp = useInstalledApp();
  const { data: trendingItems = [] } = usePlexTrending(!user && !loading);
  const [showOnboarding, setShowOnboarding] = useState(
    () => !detectInstalledApp() && shouldShowOnboarding(),
  );
  const [selectedProfile, setSelectedProfile] = useState<WatchingProfile | null>(
    () => getSelectedWatchingProfile(),
  );
  const [showWhosWatching, setShowWhosWatching] = useState(true);

  useEffect(() => {
    if (user) {
      navigate("/", { replace: true });
    }
  }, [user, navigate]);

  
  const [view, setView] = useState<AuthView>(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("view") === "signup"
      ? "signup"
      : "signin",
  );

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

  const isSignUp = view === "signup";
  const collageItems = trendingItems.filter((item) => item.imageUrl).slice(0, 32);
  const collageTiles = collageItems.length
    ? Array.from({ length: 48 }, (_, index) => collageItems[index % collageItems.length])
    : [];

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
    const { error } = isSignUp
      ? await signUpWithEmail(email, password, referralCode)
      : await signInWithEmail(email, password);
    if (error) setError(authErrorMessage(error));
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
    if (error) { setError(authErrorMessage(error)); return; }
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

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" variant="primary" />
      </div>
    );
  }

  if (!user && !isInstalledApp && showOnboarding) {
    return <OnboardingScreen onComplete={() => setShowOnboarding(false)} />;
  }

  if (!user && showWhosWatching) {
    return (
      <WhosWatchingScreen
        onSelectProfile={(profile, mode) => {
          setSelectedProfile(profile);
          if (mode) setView(mode);
          setShowWhosWatching(false);
        }}
      />
    );
  }

  if (!user) {
    // Google / Apple sign-in run through our own auth project, proxied via
    // iblix.app so the consent screen shows our domain.
    const handleOAuth = async (provider: "google" | "apple") => {
      setError(""); setInfo(""); setAuthLoading(true);
      try {
        if (provider === "google") await signInWithGoogle(referralCode);
        else await signInWithApple(referralCode);
      } catch (err) {
        setError(userErrorMessage(err));
      } finally {
        setAuthLoading(false);
      }
    };




    return (
      <div className="auth-page keep-dark relative min-h-screen overflow-hidden text-white">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-45"
          style={{ backgroundImage: `url(${authBackdrop})` }}
        />
        {collageTiles.length > 0 && (
          <div className="auth-poster-collage" aria-hidden="true">
            <div className="auth-poster-collage__wall">
              {collageTiles.map((item, index) => (
                <img
                  key={`${item.subjectId}-${index}`}
                  src={item.imageUrl}
                  alt=""
                  loading={index < 16 ? "eager" : "lazy"}
                />
              ))}
            </div>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-black/55" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.36)_45%,rgba(0,0,0,0.78)_100%)]" />

        <button
          type="button"
          onClick={() => setShowWhosWatching(true)}
          className="safe-top absolute left-5 z-20 mt-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/45 pl-2 pr-3.5 py-1.5 text-sm font-semibold text-white hover:bg-black/65"
          aria-label="Switch watching profile"
        >
          {selectedProfile ? (
            <>
              <span className="h-6 w-6 shrink-0">
                <ProfileAvatarTile color={selectedProfile.color} size="sm" />
              </span>
              <span className="max-w-[110px] truncate">{selectedProfile.name}</span>
            </>
          ) : (
            <>
              <ArrowLeft className="h-4 w-4" />
              <span>Profiles</span>
            </>
          )}
        </button>

        <button
          onClick={() => { setView(isSignUp ? "signin" : "signup"); setError(""); setPassword(""); setConfirmPassword(""); }}
          className="safe-top absolute right-5 z-20 mt-3 rounded-full border border-white/25 bg-black/45 px-4 py-2 text-sm font-semibold text-white hover:bg-black/65"
        >
          {isSignUp ? "Sign In" : "Sign Up"}
        </button>

        <main
          className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center gap-5 px-5 py-8 text-white"
          style={{
            paddingTop: "max(2rem, calc(env(safe-area-inset-top, 0px) + 1.5rem))",
            paddingBottom: "max(2rem, calc(env(safe-area-inset-bottom, 0px) + 1.5rem))",
          }}
        >
          <button onClick={() => navigate("/")} aria-label="iBlix home" className="mb-1 shrink-0">
            <img src={iblixLogo} alt="iBlix" className="h-16 w-auto drop-shadow-lg sm:h-20" />
          </button>
          <section className="w-full max-w-[440px]">

          <AnimatePresence mode="wait">
            {(view === "signin" || view === "signup") && (
              <motion.div key="auth" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <p className="mb-2 text-xs font-black uppercase tracking-[0.2em] text-red-400">Welcome to iBlix</p>
                <h1 className="mb-2 text-3xl font-black tracking-tight text-white">
                  {isSignUp ? "Create your account" : "Sign in"}
                </h1>
                <p className="mb-6 text-sm leading-relaxed text-white/65">
                  {isSignUp ? "Create an account to start your next movie night." : "Sign in to continue watching on iBlix."}
                </p>

                <div className="space-y-3">

                  {/* Social sign-in */}
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => handleOAuth("google")}
                      disabled={authLoading}
                      className="auth-google-button flex w-full h-12 items-center justify-center gap-3 rounded-lg bg-secondary border border-border text-sm font-semibold text-white hover:bg-accent disabled:opacity-60"
                    >
                      <GoogleIcon />
                      Continue with Google
                    </button>
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      title="Coming soon"
                      className="relative flex w-full h-12 items-center justify-center gap-3 rounded-lg bg-secondary border border-border text-sm font-semibold text-muted-foreground opacity-60 cursor-not-allowed select-none"
                    >
                      <Apple className="h-5 w-5 fill-current" />
                      Continue with Apple
                      <span className="absolute right-3 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                        Coming soon
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3 py-1">
                    <div className="h-px flex-1 bg-white/15" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">or continue with email</span>
                    <div className="h-px flex-1 bg-white/15" />
                  </div>

                  <form onSubmit={handleEmailAuth} className="space-y-3">
                    <input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-12 rounded-lg bg-secondary border border-border px-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-red-600" />

                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="Password"
                        required
                        minLength={7}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full h-12 rounded-lg bg-secondary border border-border px-4 pr-12 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-red-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-white/5"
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
                            className="w-full h-12 rounded-lg bg-secondary border border-border px-4 pr-12 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-red-600"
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

                        <div className="rounded-lg bg-secondary border border-border p-3 space-y-1.5">
                          <p className="text-[11px] font-bold text-foreground/80 uppercase">Password requirements</p>
                          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                            {[
                              { label: "At least 7 characters", ok: passwordChecks.length },
                              { label: "One lowercase letter", ok: passwordChecks.lower },
                              { label: "One uppercase letter", ok: passwordChecks.upper },
                              { label: "One number", ok: passwordChecks.number },
                              { label: "One special character", ok: passwordChecks.special },
                            ].map((req) => (
                              <div key={req.label} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <span className={`h-1.5 w-1.5 rounded-full ${req.ok ? "bg-emerald-400" : "bg-white/30"}`} />
                                <span className={req.ok ? "text-foreground" : ""}>{req.label}</span>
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
                <button onClick={() => { setView("signin"); setError(""); setInfo(""); }} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-xs mb-4">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
                </button>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-600/15 ring-8 ring-red-600/5">
                  <Mail className="h-6 w-6 text-red-500" />
                </div>
                <h1 className="text-2xl font-extrabold text-foreground text-center">Reset your password</h1>
                <p className="text-xs text-white/60 text-center mt-2 mb-6">
                  Enter your email and we'll send you a 6-digit code to reset your password.
                </p>
                <form onSubmit={handleForgotRequest} className="space-y-3">
                  <input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-12 rounded-lg bg-secondary border border-border px-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-red-600" />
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
                <p className="text-xs text-muted-foreground text-center mt-2 mb-1">
                  Paste the 6-digit code we sent to
                </p>
                <p className="text-xs text-foreground text-center font-bold mb-5">{email}</p>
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
                      className="w-full h-12 rounded-lg bg-secondary border border-border px-4 pr-12 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-red-600"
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
                    className="w-full text-xs text-muted-foreground hover:text-foreground text-center"
                  >
                    Didn't get a code? Send another
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
          </section>
        </main>
      </div>
    );
  }

  // Authenticated users are redirected to the homepage; this page is only for auth forms.
  return (
    <div className="page-surface min-h-screen bg-black flex items-center justify-center">
      <LoadingSpinner size="lg" variant="white" />
    </div>
  );
};

export default Profile;

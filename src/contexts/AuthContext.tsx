import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { oauthClient, isAuthProxyHost } from "@/integrations/supabase/auth-client";
import { runAuthPreflight, PROXY_AUTH_ORIGIN } from "@/lib/auth-preflight";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { identifyPushUser, logoutPushUser } from "@/services/push-notifications";
import type { User, Session } from "@supabase/supabase-js";
import { clearPendingReferralCode, getPendingReferralCode, storePendingReferralCode } from "@/lib/referral";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signInWithGoogle: (referralCode?: string | null) => Promise<void>;
  signInWithApple: (referralCode?: string | null) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithEmail: (email: string, password: string, referralCode?: string | null) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const referralClaimInFlight = useRef(false);
  const authEventSeen = useRef(false);
  const pushUserId = useRef<string | null>(null);

  useEffect(() => {
    const nextUserId = user?.id ?? null;
    const previousUserId = pushUserId.current;
    pushUserId.current = nextUserId;

    void (async () => {
      if (previousUserId && previousUserId !== nextUserId) {
        await logoutPushUser().catch((error) => console.warn("[Push] Unable to unlink signed-out user", error));
      }
      if (nextUserId) {
        await identifyPushUser(nextUserId).catch((error) => console.warn("[Push] User identification failed", error));
      }
    })();
  }, [user?.id]);

  const claimPendingReferral = () => {
    const inviteCode = getPendingReferralCode();
    if (!inviteCode || referralClaimInFlight.current) return;
    referralClaimInFlight.current = true;
    window.setTimeout(() => {
      void supabase.functions.invoke("coin-rewards", {
        body: { action: "claim-referral", inviteCode },
      }).then(({ error }) => {
        if (!error) clearPendingReferralCode();
      }).catch(() => {
        // Keep the invite code for the next authenticated session retry.
      }).finally(() => {
        referralClaimInFlight.current = false;
      });
    }, 0);
  };

  useEffect(() => {
    storePendingReferralCode(new URLSearchParams(window.location.search).get("ref"));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      authEventSeen.current = true;
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) claimPendingReferral();
      if (session?.user && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        void import("@/services/progress-sync").then((m) => m.pullAllRemoteProgress());
        void import("@/services/downloads-sync").then(async (m) => {
          await m.pushAllLocalDownloads();
          await m.pullAllRemoteDownloads();
        });
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (authEventSeen.current) return;
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) {
        claimPendingReferral();
        void import("@/services/progress-sync").then((m) => m.pullAllRemoteProgress());
        void import("@/services/downloads-sync").then(async (m) => {
          await m.pushAllLocalDownloads();
          await m.pullAllRemoteDownloads();
        });
      }
    }).catch((error) => {
      console.error("[Auth] Initial session lookup failed", error);
      if (!authEventSeen.current) setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    let active = true;
    const recordPresence = async () => {
      if (!active || document.visibilityState !== "visible") return;
      const { error } = await supabase.rpc("record_user_presence");
      if (error && active) {
        console.warn("[Presence] Unable to update last-seen timestamp", error);
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void recordPresence();
    };

    void recordPresence();
    const interval = window.setInterval(recordPresence, 60_000);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [user?.id]);

  /**
   * Validate the iblix.app proxy + callback wiring before handing off to
   * Google. Returns the client to issue the authorize request with, or throws
   * a user-friendly error when nothing is usable.
   */
  const resolveGoogleClient = async () => {
    const authOrigin = isAuthProxyHost() ? window.location.origin : PROXY_AUTH_ORIGIN;
    const preflight = await runAuthPreflight(authOrigin);
    if (preflight.ok) return oauthClient();

    // Proxy or callback misconfigured — fall back to the backend auth server
    // only if it is itself healthy, so the user still gets a working sign-in.
    if (!preflight.proxyOk || !preflight.callbackOk) {
      const direct = await runAuthPreflight(
        import.meta.env.VITE_SUPABASE_URL as string,
        window.location.origin,
      );
      if (direct.proxyOk && direct.googleEnabled) return supabase;
    }

    throw new Error(preflight.reason ?? "Something went wrong. Please try again.");
  };

  const signInWithGoogle = async (referralCode?: string | null) => {
    storePendingReferralCode(referralCode);
    // The Lovable OAuth broker (/~oauth/*) is only served on Lovable-hosted
    // origins. On any other host (custom deploy, Capacitor WebView) those paths
    // 404, so we go straight to Supabase's Google redirect flow instead.
    if (Capacitor.isNativePlatform()) {
      // Validate proxy + callback wiring before attaching listeners / opening
      // the browser, so misconfiguration surfaces as a clean message.
      const nativeClient = await resolveGoogleClient();
      const callbackUrl = "com.iblix.app://auth/callback";
      const callbackParams = new URLSearchParams({ native: "1" });
      if (referralCode) callbackParams.set("ref", referralCode);
      const webCallbackUrl = `https://www.iblix.app/auth/callback?${callbackParams.toString()}`;
      let listenerRemoved = false;
      let listener: Awaited<ReturnType<typeof App.addListener>> | undefined;
      listener = await App.addListener("appUrlOpen", async ({ url }) => {
        if (!url.startsWith(callbackUrl)) return;
        storePendingReferralCode(new URL(url).searchParams.get("ref"));
        await Browser.close().catch(() => undefined);
        if (!listenerRemoved) {
          listenerRemoved = true;
          void listener?.remove();
        }

        const parsed = new URL(url);
        const code = parsed.searchParams.get("code");
        try {
          if (code) {
            const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
            if (exchangeError) throw exchangeError;
            return;
          }
          const hash = new URLSearchParams(parsed.hash.replace(/^#/, ""));
          const accessToken = hash.get("access_token");
          const refreshToken = hash.get("refresh_token");
          if (!accessToken || !refreshToken) throw new Error("Unable to complete sign-in");
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (sessionError) throw sessionError;
        } catch (callbackError) {
          console.error("[Auth] Unable to complete Android sign-in", callbackError);
        }
      });

      // Issue the Google OAuth authorize request through the iblix.app proxy so
      // Google shows "iblix.app" on the consent screen instead of the Supabase
      // project URL. The flow still ends back at the native app via AuthCallback.
      const client = nativeClient;
      const { data, error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: webCallbackUrl,
          skipBrowserRedirect: true,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error || !data.url) {
        void listener.remove();
        throw error ?? new Error("Unable to start sign-in");
      }

      await Browser.open({ url: data.url });
      return;
    }

    // Web: runtime check — issue the authorize request through the iblix.app
    // /auth/v1 proxy (same-origin on iblix.app, otherwise www.iblix.app) so the
    // consent screen shows our domain. Fall back to the backend only if the
    // proxy is unreachable (e.g. local dev).
    const webClient = await resolveGoogleClient();
    const { error } = await webClient.auth.signInWithOAuth({
      provider: "google",
      options: {
          redirectTo: `${window.location.origin}/auth/callback${referralCode ? `?ref=${encodeURIComponent(referralCode)}` : ""}`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) throw error;
  };

  /**
   * Apple sign-in — mirrors the Google flow: proxy-preflighted authorize
   * request so the consent screen shows iblix.app, native deep-link back via
   * AuthCallback on Capacitor.
   */
  const signInWithApple = async (referralCode?: string | null) => {
    storePendingReferralCode(referralCode);
    if (Capacitor.isNativePlatform()) {
      const client = await resolveGoogleClient();
      const callbackUrl = "com.iblix.app://auth/callback";
      const callbackParams = new URLSearchParams({ native: "1" });
      if (referralCode) callbackParams.set("ref", referralCode);
      const webCallbackUrl = `https://www.iblix.app/auth/callback?${callbackParams.toString()}`;
      let listenerRemoved = false;
      let listener: Awaited<ReturnType<typeof App.addListener>> | undefined;
      listener = await App.addListener("appUrlOpen", async ({ url }) => {
        if (!url.startsWith(callbackUrl)) return;
        storePendingReferralCode(new URL(url).searchParams.get("ref"));
        await Browser.close().catch(() => undefined);
        if (!listenerRemoved) {
          listenerRemoved = true;
          void listener?.remove();
        }
        const parsed = new URL(url);
        const code = parsed.searchParams.get("code");
        try {
          if (code) {
            const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
            if (exchangeError) throw exchangeError;
            return;
          }
          const hash = new URLSearchParams(parsed.hash.replace(/^#/, ""));
          const accessToken = hash.get("access_token");
          const refreshToken = hash.get("refresh_token");
          if (!accessToken || !refreshToken) throw new Error("Unable to complete sign-in");
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (sessionError) throw sessionError;
        } catch (callbackError) {
          console.error("[Auth] Unable to complete Apple sign-in", callbackError);
        }
      });

      const { data, error } = await client.auth.signInWithOAuth({
        provider: "apple",
        options: { redirectTo: webCallbackUrl, skipBrowserRedirect: true },
      });
      if (error || !data.url) {
        void listener.remove();
        throw error ?? new Error("Unable to start sign-in");
      }
      await Browser.open({ url: data.url });
      return;
    }

    const webClient = await resolveGoogleClient();
    const { error } = await webClient.auth.signInWithOAuth({
      provider: "apple",
      options: { redirectTo: `${window.location.origin}/auth/callback${referralCode ? `?ref=${encodeURIComponent(referralCode)}` : ""}` },
    });
    if (error) throw error;
  };

  const signInWithEmail = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signUpWithEmail = async (email: string, password: string, referralCode?: string | null) => {
    storePendingReferralCode(referralCode);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback${referralCode ? `?ref=${encodeURIComponent(referralCode)}` : ""}`,
      },
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signInWithGoogle, signInWithApple, signInWithEmail, signUpWithEmail, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

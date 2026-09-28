import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { storePendingReferralCode } from "@/lib/referral";

const NATIVE_CALLBACK = "com.iblix.app://auth/callback";

/** Public OAuth landing page that hands Android authorization back to iBlix. */
const AuthCallback = () => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    storePendingReferralCode(params.get("ref"));
    if (params.get("native") === "1") {
      params.delete("native");
      const query = params.toString();
      window.location.replace(`${NATIVE_CALLBACK}${query ? `?${query}` : ""}${window.location.hash}`);
      return;
    }

    let cancelled = false;
    const finishSignIn = async () => {
      try {
        let { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        const code = params.get("code");
        if (!data.session && code) {
          const exchanged = await supabase.auth.exchangeCodeForSession(code);
          if (exchanged.error) throw exchanged.error;
          data = exchanged.data;
        }

        if (cancelled) return;
        if (data.session?.user) {
          window.location.replace("/me");
        } else {
          setFailed(true);
        }
      } catch (error) {
        console.error("[AuthCallback] Unable to restore signed-in session", error);
        if (!cancelled) setFailed(true);
      }
    };

    void finishSignIn();
    return () => { cancelled = true; };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-center text-foreground">
      <div>
        <img src="/iblix-app-logo.jpg" alt="iBlix" className="mx-auto h-20 w-20 rounded-[3px] object-cover" />
        {failed ? (
          <>
            <h1 className="mt-5 text-xl font-black">Sign-in could not be completed</h1>
            <p className="mt-2 text-sm text-muted-foreground">Your account was not changed. Please try signing in again.</p>
            <Link to="/profile?view=signin" className="mt-5 inline-flex h-10 items-center bg-primary px-5 text-sm font-bold text-primary-foreground">
              Return to sign in
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-5 text-xl font-black">Finishing sign-in…</h1>
            <p className="mt-2 text-sm text-muted-foreground">Restoring your iBlix account session.</p>
          </>
        )}
      </div>
    </main>
  );
};

export default AuthCallback;
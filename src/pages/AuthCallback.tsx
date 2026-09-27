import { useEffect } from "react";
import { storePendingReferralCode } from "@/lib/referral";

const NATIVE_CALLBACK = "com.iblix.app://auth/callback";

/** Public OAuth landing page that hands Android authorization back to iBlix. */
const AuthCallback = () => {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    storePendingReferralCode(params.get("ref"));
    if (params.get("native") !== "1") {
      window.location.replace("/");
      return;
    }
    params.delete("native");
    const query = params.toString();
    window.location.replace(`${NATIVE_CALLBACK}${query ? `?${query}` : ""}${window.location.hash}`);
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-center text-foreground">
      <div>
        <img src="/iblix-app-logo.jpg" alt="iBlix" className="mx-auto h-20 w-20 rounded-[3px] object-cover" />
        <h1 className="mt-5 text-xl font-black">Finishing sign-in…</h1>
        <p className="mt-2 text-sm text-muted-foreground">Returning you to the iBlix app.</p>
      </div>
    </main>
  );
};

export default AuthCallback;
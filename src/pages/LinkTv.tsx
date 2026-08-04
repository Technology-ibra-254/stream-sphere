import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { claimLinkCode } from "@/services/tv-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { CheckCircle2, Tv } from "lucide-react";

/** Phone-side page for approving an Android TV pairing code. */
const LinkTv = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate("/profile?view=signin", { replace: true });
  }, [loading, user, navigate]);

  const submit = async () => {
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) {
      toast.error("Enter the code shown on your TV");
      return;
    }
    setBusy(true);
    try {
      await claimLinkCode(clean);
      setDone(true);
      toast.success("TV linked to your account");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "link_failed";
      toast.error(
        msg === "code_not_found"
          ? "That code doesn't exist. Check the TV screen."
          : msg === "code_expired"
            ? "That code expired. Get a new one on your TV."
            : msg === "code_already_used"
              ? "That code was already used."
              : "Could not link the TV. Try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-5 py-14">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 text-primary">
          {done ? <CheckCircle2 className="h-8 w-8" /> : <Tv className="h-8 w-8" />}
        </div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">
          {done ? "Your TV is linked" : "Link your TV"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {done
            ? "Watch history, Continue Watching, My List and your Premium status now sync to that TV."
            : "Open iBlix on your Android TV, go to Me → Sync account, and enter the pairing code below."}
        </p>

        {!done && (
          <div className="mt-8 space-y-4">
            <Input
              value={code}
              onChange={(ev) => setCode(ev.target.value.toUpperCase())}
              placeholder="ABC123"
              maxLength={8}
              autoCapitalize="characters"
              className="h-14 text-center text-2xl font-black tracking-[0.4em]"
            />
            <Button className="h-12 w-full text-base font-bold" onClick={submit} disabled={busy}>
              {busy ? "Linking…" : "Link TV"}
            </Button>
          </div>
        )}

        <Button variant="ghost" className="mt-6" onClick={() => navigate("/me")}>
          Back to my account
        </Button>
      </div>
    </div>
  );
};

export default LinkTv;

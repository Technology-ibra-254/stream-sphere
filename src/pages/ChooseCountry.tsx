import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Globe2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCountry } from "@/hooks/use-country";
import { COUNTRIES, currencyForCountry } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const ChooseCountry = () => {
  const navigate = useNavigate();
  const { setCountry } = useCountry();
  const [selectedCountry, setSelectedCountry] = useState("");
  const [saving, setSaving] = useState(false);

  const continueToHome = async () => {
    if (!selectedCountry || saving) return;
    setSaving(true);
    try {
      await setCountry(selectedCountry);
      const { error } = await supabase.auth.updateUser({
        data: { country_code: selectedCountry, country_selected: true },
      });
      if (error) throw error;
      navigate("/", { replace: true });
    } catch {
      toast.error("We couldn't save your country. Please try again.");
      setSaving(false);
    }
  };

  return (
    <main className="page-surface flex min-h-screen items-center justify-center bg-background px-5 py-10 text-foreground">
      <section className="w-full max-w-md border border-border bg-card p-6 shadow-xl sm:p-8">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Globe2 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-black">Where are you watching from?</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Choose your country to show Premium prices in your local currency. You can change it later.
        </p>

        <label className="mt-6 block text-xs font-bold uppercase tracking-wider text-muted-foreground" htmlFor="country">
          Country or region
        </label>
        <select
          id="country"
          value={selectedCountry}
          onChange={(event) => setSelectedCountry(event.target.value)}
          className="mt-2 h-12 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="" disabled>Select your country</option>
          {COUNTRIES.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name} · {currencyForCountry(country.code)}
            </option>
          ))}
        </select>

        <Button
          type="button"
          onClick={() => void continueToHome()}
          disabled={!selectedCountry || saving}
          className="mt-5 h-12 w-full rounded-md font-black"
        >
          {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Continue to iBlix"}
        </Button>
      </section>
    </main>
  );
};

export default ChooseCountry;

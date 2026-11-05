import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Globe2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCountry } from "@/hooks/use-country";
import { COUNTRIES } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const ChooseCountry = () => {
  const navigate = useNavigate();
  const { setCountry } = useCountry();
  const [selectedCountry, setSelectedCountry] = useState("");
  const [saving, setSaving] = useState(false);
  const flagForCountry = (code: string) =>
    String.fromCodePoint(...[...code.toUpperCase()].map((char) => 127397 + char.charCodeAt(0)));
  const backgroundCountries = [...COUNTRIES.slice(0, 18), ...COUNTRIES.slice(18, 36)];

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
    <main className="page-surface relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-5 py-10 text-foreground">
      <div aria-hidden="true" className="country-picker-backdrop pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,hsl(var(--primary)/0.16),transparent_65%)]" />
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className={`country-picker-track absolute flex w-max items-center gap-5 whitespace-nowrap ${row === 1 ? "country-picker-track-reverse" : ""}`}
            style={{ top: `${14 + row * 31}%` }}
          >
            {[...backgroundCountries, ...backgroundCountries].map((country, index) => (
              <span
                key={`${row}-${country.code}-${index}`}
                className="rounded-full border border-border/50 bg-card/60 px-4 py-2 text-2xl shadow-sm backdrop-blur-sm sm:px-5 sm:py-3 sm:text-3xl"
              >
                {flagForCountry(country.code)}
                <span className="ml-2 text-xs font-bold tracking-wide text-muted-foreground sm:text-sm">{country.name}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
      <section className="relative z-10 w-full max-w-md rounded-2xl border border-border/80 bg-card/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Globe2 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-black">Choose your country</h1>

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
              {country.name}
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

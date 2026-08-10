import { useEffect, useState } from "react";
import { COUNTRY_CURRENCY, currencyForCountry, formatMoney } from "@/lib/pricing";
import { useCountry } from "@/hooks/use-country";

interface RateCache {
  base: "KES";
  rates: Record<string, number>;
  fetchedAt: number;
}

const CACHE_KEY = "iblix.fxrates.kes.v1";
const TTL_MS = 24 * 60 * 60 * 1000;

const readCache = (): RateCache | null => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RateCache;
    if (Date.now() - parsed.fetchedAt > TTL_MS) return null;
    return parsed;
  } catch { return null; }
};

const writeCache = (c: RateCache) => {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch { /* ignore */ }
};

let inflight: Promise<RateCache | null> | null = null;

const fetchRates = async (): Promise<RateCache | null> => {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const res = await fetch("https://open.er-api.com/v6/latest/KES");
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.result !== "success" || !data?.rates) return null;
      const c: RateCache = { base: "KES", rates: data.rates, fetchedAt: Date.now() };
      writeCache(c);
      return c;
    } catch { return null; }
    finally { inflight = null; }
  })();
  return inflight;
};

/** Approximate fallbacks (per 1 KES) used only if the FX API is unreachable. */
const FALLBACK: Record<string, number> = {
  USD: 0.0077, EUR: 0.0071, GBP: 0.0060, NGN: 11.8, GHS: 0.11,
  ZAR: 0.14, UGX: 28.5, TZS: 20.1, RWF: 10.4, INR: 0.65,
  AED: 0.028, SAR: 0.029, CAD: 0.0106, AUD: 0.0117,
};

/**
 * Convert a KES amount to the user's country currency for display only.
 * Backend charges always remain in KES.
 */
export const useLocalPrice = (amountKes: number) => {
  const { country } = useCountry();
  const target = currencyForCountry(country);

  const [currency, setCurrency] = useState<string>(target);
  const [rate, setRate] = useState<number>(target === "KES" ? 1 : 0);
  const [ready, setReady] = useState(target === "KES");

  useEffect(() => {
    setCurrency(target);

    if (target === "KES") { setRate(1); setReady(true); return; }

    const cached = readCache();
    if (cached && cached.rates[target]) {
      setRate(cached.rates[target]); setReady(true); return;
    }

    setReady(false);
    let cancelled = false;
    fetchRates().then((c) => {
      if (cancelled) return;
      if (c && c.rates[target]) setRate(c.rates[target]);
      else if (FALLBACK[target]) setRate(FALLBACK[target]);
      else { setCurrency("USD"); setRate(FALLBACK.USD); }
      setReady(true);
    });
    return () => { cancelled = true; };
  }, [target]);

  const localAmount = amountKes * rate;
  return {
    ready,
    country,
    currency,
    localAmount,
    display: formatMoney(localAmount, currency),
    kesDisplay: formatMoney(amountKes, "KES"),
    isConverted: currency !== "KES",
  };
};

export { COUNTRY_CURRENCY };

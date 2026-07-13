import { useEffect, useState } from "react";
import { COUNTRY_CURRENCY, detectCountry, formatMoney } from "@/lib/pricing";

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

/**
 * Convert a KES amount to the user's local currency for display only.
 * Backend charges always remain in KES.
 */
export const useLocalPrice = (amountKes: number) => {
  const [currency, setCurrency] = useState<string>("KES");
  const [rate, setRate] = useState<number>(1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const country = detectCountry();
    // International users always see USD alongside KES for clarity.
    const target = country === "KE" ? "KES" : "USD";
    if (target === "KES") { setCurrency("KES"); setRate(1); setReady(true); return; }

    const cached = readCache();
    if (cached && cached.rates[target]) {
      setCurrency(target); setRate(cached.rates[target]); setReady(true); return;
    }

    let cancelled = false;
    fetchRates().then((c) => {
      if (cancelled) return;
      if (c && c.rates[target]) {
        setCurrency(target); setRate(c.rates[target]);
      } else {
        // Fallback approximate rate if FX API fails (1 KES ≈ 0.0077 USD).
        setCurrency("USD"); setRate(0.0077);
      }
      setReady(true);
    });
    return () => { cancelled = true; };
  }, []);

  const localAmount = amountKes * rate;
  return {
    ready,
    currency,
    localAmount,
    display: formatMoney(localAmount, currency),
    kesDisplay: formatMoney(amountKes, "KES"),
    isConverted: currency !== "KES",
  };
};

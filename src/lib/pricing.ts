// Central catalog for iBlix Premium plans.
// Base prices are stored in KES — backend always charges KES.
// International display prices are derived from a live FX rate (see use-local-price.ts).

export type PlanId = "premium_2weeks" | "premium_monthly" | "premium_yearly";

export interface PremiumPlan {
  id: PlanId;
  label: string;
  short: string;
  priceKes: number;
  durationDays: number;
  perMonthKes: number; // for the "under X/mo" line
  tagline: string;
  bestValue?: boolean;
}

export const PREMIUM_PLANS: PremiumPlan[] = [
  {
    id: "premium_2weeks",
    label: "2 Weeks",
    short: "2wk",
    priceKes: 60,
    durationDays: 7, // spec: "Valid for 7 Days"
    perMonthKes: 240,
    tagline: "Try Premium risk-free",
  },
  {
    id: "premium_monthly",
    label: "Monthly",
    short: "1mo",
    priceKes: 180,
    durationDays: 30,
    perMonthKes: 180,
    tagline: "Most popular",
  },
  {
    id: "premium_yearly",
    label: "Yearly",
    short: "1yr",
    priceKes: 999,
    durationDays: 365,
    perMonthKes: Math.round(999 / 12),
    tagline: "Save 54% vs monthly",
    bestValue: true,
  },
];

export const getPlan = (id: PlanId): PremiumPlan => {
  const p = PREMIUM_PLANS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown plan: ${id}`);
  return p;
};

export const planLabel = (id: string): string => {
  switch (id) {
    case "premium_2weeks": return "Premium 2 Weeks";
    case "premium_monthly": return "Premium Monthly";
    case "premium_yearly": return "Premium Yearly";
    case "free": return "Free";
    default: return id;
  }
};

/** Country → default currency + likely payment methods. Kenya-first. */
export const COUNTRY_CURRENCY: Record<string, string> = {
  KE: "KES", UG: "UGX", TZ: "TZS", RW: "RWF", NG: "NGN", GH: "GHS",
  ZA: "ZAR", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD",
  DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", IE: "EUR",
  IN: "INR", AE: "AED", SA: "SAR",
};

/** Detect country code from timezone / navigator without any external call. */
export const detectCountry = (): string => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const map: Record<string, string> = {
      "Africa/Nairobi": "KE", "Africa/Kampala": "UG", "Africa/Dar_es_Salaam": "TZ",
      "Africa/Kigali": "RW", "Africa/Lagos": "NG", "Africa/Accra": "GH",
      "Africa/Johannesburg": "ZA",
      "Europe/London": "GB", "Europe/Berlin": "DE", "Europe/Paris": "FR",
      "Europe/Madrid": "ES", "Europe/Rome": "IT", "Europe/Amsterdam": "NL",
      "America/New_York": "US", "America/Los_Angeles": "US", "America/Chicago": "US",
      "America/Toronto": "CA", "Australia/Sydney": "AU",
      "Asia/Kolkata": "IN", "Asia/Dubai": "AE", "Asia/Riyadh": "SA",
    };
    if (map[tz]) return map[tz];
  } catch { /* ignore */ }
  const lang = (navigator.language || "en-KE").split("-")[1];
  return (lang || "KE").toUpperCase();
};

export const formatMoney = (amount: number, currency: string): string => {
  try {
    return new Intl.NumberFormat(navigator.language || "en-KE", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "KES" || currency === "UGX" || currency === "TZS" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(0)}`;
  }
};

// Central catalog for iBlix Premium plans.
// Base prices are stored in KES — backend always charges KES.
// International display prices are derived from a live FX rate (see use-local-price.ts).

export type PlanId = "premium_weekly" | "premium_2weeks" | "premium_monthly" | "premium_yearly";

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
    durationDays: 14, // 2 weeks
    perMonthKes: 240,
    tagline: "Short-term access",
  },
  {
    id: "premium_monthly",
    label: "Monthly",
    short: "1mo",
    priceKes: 180,
    durationDays: 30,
    perMonthKes: 180,
    tagline: "One-time monthly access",
  },
  {
    id: "premium_yearly",
    label: "5 Months",
    short: "5mo",
    priceKes: 499,
    durationDays: 150,
    perMonthKes: Math.round(499 / 5),
    tagline: "Save about 45% vs monthly",
    bestValue: true,
  },
];

export const getPlan = (id: PlanId): PremiumPlan => {
  const p = PREMIUM_PLANS.find((x) => x.id === id);
  if (p) return p;
  if (id === "premium_weekly") {
    return {
      id,
      label: "1 Week",
      short: "1wk",
      priceKes: 35,
      durationDays: 7,
      perMonthKes: 150,
      tagline: "A week of full Premium access",
    };
  }
  throw new Error(`Unknown plan: ${id}`);
};

export const planLabel = (id: string): string => {
  switch (id) {
    case "premium_weekly": return "Premium 1 Week";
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
  ZA: "ZAR", ET: "ETB", ZM: "ZMW", MW: "MWK", BW: "BWP", MU: "MUR",
  EG: "EGP", MA: "MAD", CM: "XAF", CI: "XOF", SN: "XOF",
  US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD",
  DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", IE: "EUR",
  PT: "EUR", BE: "EUR", AT: "EUR", FI: "EUR", GR: "EUR",
  CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN",
  IN: "INR", PK: "PKR", BD: "BDT", AE: "AED", SA: "SAR", QA: "QAR",
  TR: "TRY", CN: "CNY", JP: "JPY", KR: "KRW", SG: "SGD", MY: "MYR",
  ID: "IDR", PH: "PHP", TH: "THB", VN: "VND",
  BR: "BRL", MX: "MXN", AR: "ARS", CL: "CLP", CO: "COP",
};

/** Human-readable country list used by the billing-country picker. */
export const COUNTRIES: { code: string; name: string }[] = [
  { code: "KE", name: "Kenya" }, { code: "UG", name: "Uganda" }, { code: "TZ", name: "Tanzania" },
  { code: "RW", name: "Rwanda" }, { code: "NG", name: "Nigeria" }, { code: "GH", name: "Ghana" },
  { code: "ZA", name: "South Africa" }, { code: "ET", name: "Ethiopia" }, { code: "ZM", name: "Zambia" },
  { code: "MW", name: "Malawi" }, { code: "BW", name: "Botswana" }, { code: "MU", name: "Mauritius" },
  { code: "EG", name: "Egypt" }, { code: "MA", name: "Morocco" }, { code: "CM", name: "Cameroon" },
  { code: "CI", name: "Côte d'Ivoire" }, { code: "SN", name: "Senegal" },
  { code: "US", name: "United States" }, { code: "CA", name: "Canada" }, { code: "GB", name: "United Kingdom" },
  { code: "IE", name: "Ireland" }, { code: "DE", name: "Germany" }, { code: "FR", name: "France" },
  { code: "ES", name: "Spain" }, { code: "IT", name: "Italy" }, { code: "NL", name: "Netherlands" },
  { code: "PT", name: "Portugal" }, { code: "BE", name: "Belgium" }, { code: "AT", name: "Austria" },
  { code: "FI", name: "Finland" }, { code: "GR", name: "Greece" }, { code: "CH", name: "Switzerland" },
  { code: "SE", name: "Sweden" }, { code: "NO", name: "Norway" }, { code: "DK", name: "Denmark" },
  { code: "PL", name: "Poland" }, { code: "TR", name: "Türkiye" },
  { code: "AE", name: "United Arab Emirates" }, { code: "SA", name: "Saudi Arabia" }, { code: "QA", name: "Qatar" },
  { code: "IN", name: "India" }, { code: "PK", name: "Pakistan" }, { code: "BD", name: "Bangladesh" },
  { code: "CN", name: "China" }, { code: "JP", name: "Japan" }, { code: "KR", name: "South Korea" },
  { code: "SG", name: "Singapore" }, { code: "MY", name: "Malaysia" }, { code: "ID", name: "Indonesia" },
  { code: "PH", name: "Philippines" }, { code: "TH", name: "Thailand" }, { code: "VN", name: "Vietnam" },
  { code: "AU", name: "Australia" }, { code: "NZ", name: "New Zealand" },
  { code: "BR", name: "Brazil" }, { code: "MX", name: "Mexico" }, { code: "AR", name: "Argentina" },
  { code: "CL", name: "Chile" }, { code: "CO", name: "Colombia" },
];

export const countryName = (code: string): string =>
  COUNTRIES.find((c) => c.code === code.toUpperCase())?.name ?? code.toUpperCase();

/** Currency for a country code, defaulting to USD for unlisted countries. */
export const currencyForCountry = (code: string): string =>
  COUNTRY_CURRENCY[(code || "").toUpperCase()] ?? "USD";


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

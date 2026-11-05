import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Loader2, AlertTriangle, ShieldCheck, ChevronRight } from "lucide-react";
import { getPlan, type PlanId } from "@/lib/pricing";
import { getStoredCountry } from "@/hooks/use-country";
import { useLocalPrice } from "@/hooks/use-local-price";
import { getPaymentProvider, type PaymentMethod } from "@/services/payments";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  MastercardLogo, MpesaLogo, VisaLogo, VerveLogo, AirtelLogo, PaystackLogo,
  BankLogo, EftLogo, UssdLogo, QrLogo, ApplePayLogo,
} from "@/components/PaymentLogos";
import { userErrorMessage } from "@/lib/user-error";

interface Props {
  open: boolean;
  onClose: () => void;
  planId: PlanId | null;
}

interface MethodDef {
  id: PaymentMethod;
  label: string;
  sub: string;
  logo: React.ReactNode;
  /** Countries this method is offered in. Omitted = available everywhere. */
  countries?: string[];
}

const ALL_METHODS: MethodDef[] = [
  { id: "mpesa", label: "M-PESA", sub: "Safaricom, Airtel Money & more", logo: <MpesaLogo className="h-7 w-16" />, countries: ["KE"] },
  {
    id: "mobile_money", label: "Mobile Money", sub: "OPay, Airtel Money, MTN MoMo & more",
    logo: <AirtelLogo className="h-7 w-16" />, countries: ["NG", "GH", "UG", "TZ", "RW", "ZM", "CI", "SN"],
  },
  {
    id: "card", label: "Credit / Debit Card", sub: "Visa, Mastercard, Verve",
    logo: (
      <div className="flex flex-col items-center justify-center gap-1">
        <VisaLogo className="h-5 w-11" />
        <div className="flex items-center gap-1.5">
          <MastercardLogo className="h-4 w-6" />
          <VerveLogo className="h-3 w-10" />
        </div>
      </div>
    ),
  },
  { id: "bank", label: "Bank Account", sub: "Pay directly from your bank", logo: <BankLogo className="h-10 w-11" /> },
  { id: "bank_transfer", label: "Bank Transfer", sub: "One-time transfer", logo: <EftLogo className="h-10 w-20" /> },
  { id: "ussd", label: "USSD", sub: "Dial from your phone", logo: <UssdLogo className="h-11 w-14" /> },
  { id: "qr", label: "QR Code", sub: "Scan with your bank app", logo: <QrLogo className="h-10 w-10" /> },
  { id: "eft", label: "Instant EFT", sub: "Pay from your bank instantly", logo: <EftLogo className="h-10 w-20" />, countries: ["ZA"] },
  { id: "apple_pay", label: "Apple Pay", sub: "Fast, secure checkout", logo: <ApplePayLogo className="h-6 w-16" /> },
];

export const CheckoutSheet = ({ open, onClose, planId }: Props) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const country = getStoredCountry();
  const isKenya = country === "KE";
  const plan = planId ? getPlan(planId) : null;
  const price = useLocalPrice(plan?.priceKes ?? 0);

  const methods = ALL_METHODS.filter((m) => !m.countries || m.countries.includes(country));
  const [method, setMethod] = useState<PaymentMethod>(isKenya ? "mpesa" : "card");
  const [submitting, setSubmitting] = useState<PaymentMethod | null>(null);
  const [error, setError] = useState("");

  const handleClose = () => { setError(""); setSubmitting(null); onClose(); };

  const handlePay = async (chosen: PaymentMethod) => {
    if (!plan || !user) {
      navigate("/profile?mode=signin");
      return;
    }
    setMethod(chosen);
    setSubmitting(chosen);
    setError("");
    try {
      const provider = getPaymentProvider("paystack");
      const res = await provider.createCheckout({
        planId: plan.id,
        method: chosen,
        amountLocal: price.localAmount,
        currency: price.currency,
      });
      const paymentId = (res as { paymentId?: string }).paymentId;
      if (!res.redirectUrl) {
        throw new Error("The checkout page could not be opened. Please try again in a moment.");
      }
      if (paymentId) sessionStorage.setItem("iblix.pendingPaymentId", paymentId);
      window.location.assign(res.redirectUrl);
    } catch (e) {
      const raw = e instanceof Error ? e.message : "Payment could not be started.";
      const msg = /unauthorized|jwt|session/i.test(raw)
        ? "Your login session expired. Please sign in again, then retry payment."
        : /non-2xx|Edge Function/i.test(raw)
          ? "Payment could not be started right now. Please try again in a moment."
          : userErrorMessage(e);
      setError(msg);
      setSubmitting(null);
    }
  };

  return (
    <AnimatePresence>
      {open && plan && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-[90] bg-black/60"
          />
          <motion.div
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed inset-x-0 bottom-0 z-[91] max-h-[92vh] bg-white text-neutral-900 border-t border-neutral-200 rounded-t-[3px] shadow-2xl flex flex-col"
          >
            <div className="flex justify-center pt-2 pb-1">
              <div className="w-12 h-1.5 rounded-full bg-neutral-300" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-6 pt-2 pb-4 border-b border-neutral-100">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[hsl(357_95%_47%)] font-black">iBlix</p>
                <h2 className="text-xl font-black text-neutral-900 leading-tight">Complete your subscription</h2>
              </div>
              <button
                onClick={handleClose}
                className="h-9 w-9 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4 text-neutral-700" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 pb-8 pt-5 space-y-5">
              {/* Plan summary */}
              <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12px] uppercase tracking-wider text-[hsl(357_95%_47%)] font-black">
                      {plan.label} Plan
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {plan.durationDays} days · no auto-renew
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[hsl(357_95%_47%)] leading-none">
                      {price.ready ? price.display : "Price unavailable"}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-neutral-500">
                  This is an estimate in your selected country&apos;s currency. Your payment provider or bank may apply its own exchange rate at checkout.
                </p>
              </div>

              {/* Payment methods list — Netflix style */}
              <div>
                <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-black mb-2">
                  Choose a payment method
                </p>
                <div className="rounded-2xl border border-neutral-200 divide-y divide-neutral-100 overflow-hidden bg-white">
                  {methods.map((m) => {
                    const isSubmitting = submitting === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => handlePay(m.id)}
                        disabled={submitting !== null}
                        className="w-full flex items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-neutral-50 disabled:opacity-60"
                      >
                        <span className="h-12 w-16 flex items-center justify-center shrink-0">
                          {m.logo}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[15px] font-black text-neutral-900 leading-tight">
                            {m.label}
                          </span>
                          <span className="block text-[12px] font-semibold text-neutral-500 mt-0.5 truncate">
                            {m.sub}
                          </span>
                        </span>
                        {isSubmitting ? (
                          <Loader2 className="h-5 w-5 text-[hsl(357_95%_47%)] animate-spin shrink-0" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-neutral-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Supported brands */}
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="rounded-lg bg-white border border-neutral-200 px-2 py-1.5 flex items-center justify-center"><MpesaLogo className="h-5 w-12" /></span>
                  <span className="rounded-lg bg-white border border-neutral-200 px-3 py-1.5 flex items-center justify-center"><VisaLogo className="h-5 w-9" /></span>
                  <span className="rounded-lg bg-white border border-neutral-200 px-3 py-1.5 flex items-center justify-center"><MastercardLogo className="h-6 w-7" /></span>
                  <span className="rounded-lg bg-white border border-neutral-200 px-2 py-1.5 flex items-center justify-center"><VerveLogo className="h-4 w-10" /></span>
                  <span className="rounded-lg bg-white border border-neutral-200 px-2 py-1.5 flex items-center justify-center"><AirtelLogo className="h-4 w-12" /></span>
                  <span className="rounded-lg bg-white border border-neutral-200 px-2 py-1.5 flex items-center justify-center"><PaystackLogo className="h-4 w-16" /></span>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-700 font-semibold">{error}</p>
                </div>
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500 font-bold">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Secured by Paystack · 256-bit encryption</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CheckoutSheet;

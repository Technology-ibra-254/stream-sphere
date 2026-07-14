import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Loader2, AlertTriangle, ShieldCheck, ExternalLink } from "lucide-react";
import { getPlan, formatMoney, detectCountry, type PlanId } from "@/lib/pricing";
import { useLocalPrice } from "@/hooks/use-local-price";
import { getPaymentProvider, type PaymentMethod } from "@/services/payments";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { MastercardLogo, MpesaLogo, VisaLogo } from "@/components/PaymentLogos";

interface Props {
  open: boolean;
  onClose: () => void;
  planId: PlanId | null;
}

export const CheckoutSheet = ({ open, onClose, planId }: Props) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const country = detectCountry();
  const isKenya = country === "KE";
  const plan = planId ? getPlan(planId) : null;
  const price = useLocalPrice(plan?.priceKes ?? 0);

  const [method, setMethod] = useState<PaymentMethod>(isKenya ? "mpesa" : "card");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);

  const reset = () => {
    setError(""); setPendingUrl(null); setSubmitting(false);
  };

  const handleClose = () => { reset(); onClose(); };

  const handlePay = async () => {
    if (!plan || !user) {
      navigate("/profile?mode=signin");
      return;
    }
    if (method === "mpesa" && !/^\+?\d{9,15}$/.test(phone.replace(/\s+/g, ""))) {
      setError("Enter a valid M-PESA phone number (e.g. +2547XXXXXXXX).");
      return;
    }
    setSubmitting(true); setError("");
    try {
      const provider = getPaymentProvider("intasend");
      const res = await provider.createCheckout({
        planId: plan.id,
        method,
        phone: method === "mpesa" ? phone : undefined,
        amountLocal: price.localAmount,
        currency: price.currency,
      });
      const paymentId = (res as { paymentId?: string }).paymentId;
      if (method === "card") {
        if (!res.redirectUrl) {
          throw new Error("The card checkout page could not be opened. Please try again or use M-PESA.");
        }
        if (paymentId) sessionStorage.setItem("iblix.pendingPaymentId", paymentId);
        window.location.assign(res.redirectUrl);
        return;
      }
      // M-PESA: STK push has been triggered — take the user to the confirmation
      // page where we poll for completion and show congratulations.
      if (paymentId) {
        navigate(`/payment/success?paymentId=${paymentId}`);
      } else {
        setPendingUrl("stk");
      }
    } catch (e) {
      const raw = e instanceof Error ? e.message : "Payment could not be started.";
      // Friendlier fallbacks for common IntaSend messages
      const msg = /unauthorized|jwt|session/i.test(raw)
        ? "Your login session expired. Please sign in again, then retry payment."
        : /non-2xx|Edge Function/i.test(raw)
          ? "Payment could not be started right now. Please try again in a moment."
          : raw;
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && plan && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed inset-x-0 bottom-0 z-[91] max-h-[90vh] bg-neutral-950 border-t border-white/10 rounded-t-3xl shadow-2xl flex flex-col"
          >
            <div className="flex justify-center pt-2 pb-1">
              <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>
            <div className="flex items-center justify-between px-5 pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold">Checkout</p>
                <h2 className="text-lg font-black text-white">{plan.label} Plan</h2>
              </div>
              <button onClick={handleClose} className="h-9 w-9 rounded-full bg-white/5 flex items-center justify-center">
                <X className="h-4 w-4 text-white/70" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 pb-8 space-y-4">
              {/* Price summary */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-white/70 font-semibold">Total due today</span>
                  <span className="text-2xl font-black text-white">{formatMoney(plan.priceKes, "KES")}</span>
                </div>
                {price.isConverted && price.ready && (
                  <p className="text-xs text-white/50 mt-1">
                    Approx. <span className="text-white font-bold">{price.display}</span> · charged in KES
                  </p>
                )}
                <p className="text-xs text-white/50 mt-2">
                  Access for {plan.durationDays} days. Auto-expires — no auto-renew.
                </p>
              </div>

              {/* Payment method */}
              <div>
                <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold mb-2">Payment method</p>
                <div className="grid grid-cols-2 gap-2">
                  {isKenya && (
                    <MethodChip
                      active={method === "mpesa"}
                      onClick={() => setMethod("mpesa")}
                      logo={<MpesaLogo className="h-7 w-16" />}
                      label="M-PESA"
                      sub="STK push"
                    />
                  )}
                  <MethodChip
                    active={method === "card"}
                    onClick={() => setMethod("card")}
                    logo={<CardLogos />}
                    label="Visa Card"
                    sub="Hosted page"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-white px-2 py-1"><MpesaLogo className="h-6 w-14" /></span>
                    <span className="rounded-lg bg-white px-2 py-1"><VisaLogo className="h-5 w-10" /></span>
                    <span className="rounded-lg bg-white px-2 py-1"><MastercardLogo className="h-5 w-8" /></span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-white/45 font-bold shrink-0">
                    <ExternalLink className="h-3 w-3" /> IntaSend
                  </div>
                </div>
              </div>

              {method === "mpesa" && (
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-white/50 font-bold">
                    M-PESA phone number
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+2547XXXXXXXX"
                    inputMode="tel"
                    className="mt-1 w-full h-12 rounded-xl bg-white/5 border border-white/10 px-4 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="text-[11px] text-white/50 mt-1">
                    You'll receive an STK push on this number.
                  </p>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 flex gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-200">{error}</p>
                </div>
              )}

              {pendingUrl === "stk" && (
                <div className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-3">
                  <p className="text-xs text-yellow-200 font-semibold">
                    Check your phone and enter your M-PESA PIN to complete payment. Your premium activates automatically once confirmed.
                  </p>
                </div>
              )}

              <button
                onClick={handlePay}
                disabled={submitting}
                className="w-full h-12 rounded-2xl font-black text-white text-base disabled:opacity-60 flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(90deg, hsl(0 85% 55%), hsl(20 95% 55%) 50%, hsl(45 100% 55%))" }}
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                {submitting ? "Starting payment..." : `Pay ${formatMoney(plan.priceKes, "KES")}`}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-white/40">
                <ShieldCheck className="h-3 w-3" />
                <span>Secured by IntaSend · Kenya M-PESA & global cards</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const MethodChip = ({
  active, onClick, logo, label, sub,
}: {
  active: boolean; onClick: () => void; logo: React.ReactNode; label: string; sub?: string;
}) => (
  <button
    onClick={onClick}
    className={`rounded-xl px-3 py-3 border text-left transition-colors ${
      active ? "border-primary bg-primary/10" : "border-white/10 bg-white/5"
    }`}
  >
    <div className="flex items-center gap-2 mb-1">
      <span className="h-9 min-w-12 rounded-lg bg-white flex items-center justify-center px-1.5">
        {logo}
      </span>
      <span className="text-sm font-black text-white leading-tight">{label}</span>
    </div>
    {sub && <p className="text-[10px] text-white/50">{sub}</p>}
  </button>
);

const CardLogos = () => (
  <span className="flex items-center gap-1">
    <VisaLogo className="h-5 w-9" />
    <MastercardLogo className="h-5 w-5" />
  </span>
);

export default CheckoutSheet;

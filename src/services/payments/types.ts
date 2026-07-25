import type { PlanId } from "@/lib/pricing";

export type PaymentMethod = "mpesa" | "card";

export interface CheckoutRequest {
  planId: PlanId;
  method: PaymentMethod;
  /** Phone number (E.164) — passed to Paystack as metadata for M-PESA. */
  phone?: string;
  /** Optional local currency amount for audit; backend always charges KES. */
  amountLocal?: number;
  currency?: string;
}

export interface CheckoutResult {
  /** Provider-specific reference. */
  providerRef: string;
  /** Hosted checkout URL. */
  redirectUrl?: string;
  /** Paystack access code (unused client-side but returned for completeness). */
  accessCode?: string;
  /** Our subscription_payments row id — used by the success page for polling. */
  paymentId?: string;
  status: "pending" | "success" | "failed";
}

export interface PaymentProvider {
  id: "paystack";
  displayName: string;
  supportsMpesa: (country: string) => boolean;
  supportsCard: () => boolean;
  createCheckout: (req: CheckoutRequest) => Promise<CheckoutResult>;
}

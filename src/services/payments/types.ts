import type { PlanId } from "@/lib/pricing";

export type PaymentMethod = "mpesa" | "card";

export interface CheckoutRequest {
  planId: PlanId;
  method: PaymentMethod;
  /** Phone number (E.164) for M-PESA. Ignored for card. */
  phone?: string;
  /** Optional local currency amount for audit; backend always charges KES. */
  amountLocal?: number;
  currency?: string;
}

export interface CheckoutResult {
  /** Provider-specific reference (invoice_id / tracking_id). */
  providerRef: string;
  /** Hosted checkout URL, if the provider redirects. */
  redirectUrl?: string;
  /** M-PESA STK push id when applicable. */
  stkPushId?: string;
  /** Our subscription_payments row id — used by the success page for polling. */
  paymentId?: string;
  status: "pending" | "success" | "failed";
}

export interface PaymentProvider {
  id: "intasend";
  displayName: string;
  supportsMpesa: (country: string) => boolean;
  supportsCard: () => boolean;
  createCheckout: (req: CheckoutRequest) => Promise<CheckoutResult>;
}

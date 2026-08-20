import type { PlanId } from "@/lib/pricing";

export type PaymentMethod =
  | "mpesa"
  | "card"
  | "bank"
  | "ussd"
  | "qr"
  | "bank_transfer"
  | "mobile_money"
  | "eft"
  | "apple_pay";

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
  providerRef: string;
  redirectUrl?: string;
  accessCode?: string;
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

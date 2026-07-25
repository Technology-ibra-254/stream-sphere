import type { PaymentProvider } from "./types";
import { paystackProvider } from "./paystack";

/**
 * Provider registry. Add new providers here — the rest of the app
 * only talks to `getPaymentProvider()`.
 */
const providers: Record<string, PaymentProvider> = {
  paystack: paystackProvider,
};

export const getPaymentProvider = (id: keyof typeof providers = "paystack"): PaymentProvider => {
  return providers[id];
};

export type { PaymentProvider, CheckoutRequest, CheckoutResult, PaymentMethod } from "./types";

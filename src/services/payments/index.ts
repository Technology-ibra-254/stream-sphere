import type { PaymentProvider } from "./types";
import { intasendProvider } from "./intasend";

/**
 * Provider registry. Add new providers here — the rest of the app
 * only talks to `getPaymentProvider()`.
 */
const providers: Record<string, PaymentProvider> = {
  intasend: intasendProvider,
};

export const getPaymentProvider = (id: keyof typeof providers = "intasend"): PaymentProvider => {
  return providers[id];
};

export type { PaymentProvider, CheckoutRequest, CheckoutResult, PaymentMethod } from "./types";

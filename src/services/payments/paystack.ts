import { supabase } from "@/integrations/supabase/client";
import type { PaymentProvider, CheckoutRequest, CheckoutResult } from "./types";

/**
 * Paystack provider adapter. All checkouts (card + M-PESA via mobile_money)
 * go through Paystack's hosted checkout page. The webhook + verify function
 * flip the subscription to active — the client never trusts a redirect alone.
 */
export const paystackProvider: PaymentProvider = {
  id: "paystack",
  displayName: "Paystack",
  supportsMpesa: (country) => country === "KE",
  supportsCard: () => true,
  async createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    const { data, error } = await supabase.functions.invoke("create-paystack-checkout", {
      body: req,
    });
    if (error) throw new Error(error.message);
    if (!data) throw new Error("No response from payment service");
    if ((data as { error?: string }).error) throw new Error((data as { error: string }).error);
    return data as CheckoutResult;
  },
};

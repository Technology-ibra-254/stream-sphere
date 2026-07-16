import { supabase } from "@/integrations/supabase/client";
import type { PaymentProvider, CheckoutRequest, CheckoutResult } from "./types";

/**
 * IntaSend provider adapter.
 *
 * Delegates checkout creation to the edge function `create-intasend-checkout`,
 * which is the only place that holds the IntaSend secret key.
 *
 * The webhook `intasend-webhook` is what actually flips the subscription to
 * active — the client never trusts a redirect URL alone.
 */
export const intasendProvider: PaymentProvider = {
  id: "intasend",
  displayName: "IntaSend",
  supportsMpesa: (country) => country === "KE",
  supportsCard: () => true,
  async createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    const { data, error } = await supabase.functions.invoke("create-intasend-checkout", {
      body: req,
    });
    if (error) throw new Error(error.message);
    if (!data) throw new Error("No response from payment service");
    if ((data as { error?: string }).error) throw new Error((data as { error: string }).error);
    return data as CheckoutResult;
  },
};

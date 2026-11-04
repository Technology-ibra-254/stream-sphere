import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { PlanId } from "@/lib/pricing";
import { isDesignatedAdmin } from "@/lib/admin";

export type UserRole = "guest" | "registered" | "premium";

export interface SubscriptionState {
  role: UserRole;
  isAdmin: boolean;
  plan: PlanId | "free";
  active: boolean;
  startedAt: string | null;
  expiry: string | null;
  coinPassExpiresAt: string | null;
  coinPassActive: boolean;
  daysRemaining: number;
  refresh: () => void;
  loading: boolean;
}

interface ProfileRow {
  subscription_type: PlanId | "free";
  subscription_active: boolean;
  subscription_started_at: string | null;
  subscription_expiry: string | null;
  coin_pass_expires_at: string | null;
}

interface SubscriptionQueryData {
  profile: ProfileRow | null;
  isAdmin: boolean;
  hasPendingPayment: boolean;
  pendingPaymentCreatedAt: string | null;
}

const PENDING_PAYMENT_POLL_INTERVAL_MS = 30_000;
const MAX_PENDING_PAYMENT_POLL_AGE_MS = 15 * 60_000;

/**
 * Central role + subscription state for the app.
 * Auto-expires the subscription client-side when expiry passes,
 * mirroring the server-side `expire_subscriptions()` job.
 */
export const useSubscription = (): SubscriptionState => {
  const { user, loading: authLoading } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["subscription", user?.id],
    enabled: !!user,
    staleTime: 60_000,
    refetchInterval: (query) => {
      const state = query.state.data as SubscriptionQueryData | undefined;
      if (!state?.hasPendingPayment || !state.pendingPaymentCreatedAt) return false;
      const age = Date.now() - Date.parse(state.pendingPaymentCreatedAt);
      return age >= 0 && age < MAX_PENDING_PAYMENT_POLL_AGE_MS
        ? PENDING_PAYMENT_POLL_INTERVAL_MS
        : false;
    },
    queryFn: async () => {
      if (!user) return null;
      const fetchProfile = () => supabase
        .from("profiles")
        .select("subscription_type, subscription_active, subscription_started_at, subscription_expiry, coin_pass_expires_at")
        .eq("id", user.id)
        .maybeSingle();

      let { data: profile } = await fetchProfile();

      let hasPendingPayment = false;
      let pendingPaymentCreatedAt: string | null = null;
      const profileRow = (profile ?? null) as ProfileRow | null;
      const expiryMs = profileRow?.subscription_expiry ? Date.parse(profileRow.subscription_expiry) : 0;
      const activeNow = !!profileRow?.subscription_active && expiryMs > Date.now();

      if (!activeNow) {
        const { data: pendingPayment } = await supabase
          .from("subscription_payments")
          .select("id, created_at")
          .eq("user_id", user.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (pendingPayment?.id) {
          pendingPaymentCreatedAt = pendingPayment.created_at;
          const pendingAge = Date.now() - Date.parse(pendingPayment.created_at);
          if (pendingAge >= 0 && pendingAge < MAX_PENDING_PAYMENT_POLL_AGE_MS) {
            hasPendingPayment = true;
            const { data: statusData } = await supabase.functions.invoke("check-payment-status", {
              body: { paymentId: pendingPayment.id },
            });
            if ((statusData as { status?: string } | null)?.status === "success") {
              const refreshed = await fetchProfile();
              profile = refreshed.data;
              hasPendingPayment = false;
            }
          }
        }
      }

      return {
        profile: (profile ?? null) as ProfileRow | null,
        isAdmin: isDesignatedAdmin(user.email),
        hasPendingPayment,
        pendingPaymentCreatedAt,
      };
    },
  });

  return useMemo<SubscriptionState>(() => {
    const profile = data?.profile ?? null;
    const now = Date.now();
    const expiryMs = profile?.subscription_expiry ? Date.parse(profile.subscription_expiry) : 0;
    const active = !!profile?.subscription_active && expiryMs > now;
    const coinPassExpiresAt = profile?.coin_pass_expires_at ?? null;
    const coinPassActive = !!coinPassExpiresAt && Date.parse(coinPassExpiresAt) > now;
    const plan: PlanId | "free" = active && profile?.subscription_type ? profile.subscription_type : "free";

    let role: UserRole = "guest";
    if (user) role = active ? "premium" : "registered";

    const daysRemaining = active ? Math.max(0, Math.ceil((expiryMs - now) / 86_400_000)) : 0;

    return {
      role,
      isAdmin: !!data?.isAdmin,
      plan,
      active,
      startedAt: profile?.subscription_started_at ?? null,
      expiry: profile?.subscription_expiry ?? null,
      coinPassExpiresAt,
      coinPassActive,
      daysRemaining,
      loading: authLoading || (!!user && isLoading),
      refresh: () => qc.invalidateQueries({ queryKey: ["subscription", user?.id] }),
    };
  }, [data, user, authLoading, isLoading, qc]);
};

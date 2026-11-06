import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export interface CoinAccount {
  balance: number;
  passExpiresAt: string | null;
  inviteCode: string;
  rewardedReferrals: number;
}

export const useCoinAccount = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["coin-account", user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("coin-rewards", {
        body: { action: "account" },
      });
      if (error) throw error;
      return data as CoinAccount;
    },
  });
};
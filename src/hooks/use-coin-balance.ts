import { useCoinAccount } from "@/hooks/use-coin-account";

export const useCoinBalance = () => {
  const query = useCoinAccount();
  return { ...query, data: query.data?.balance };
};
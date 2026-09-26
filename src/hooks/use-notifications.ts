import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Tables } from "@/integrations/supabase/types";

export type AppNotification = Tables<"app_notifications"> & { read: boolean };

export const useNotificationInbox = () => {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["app-notifications", user?.id],
    enabled: !!user,
    staleTime: 30_000,
    refetchInterval: 60_000,
    queryFn: async () => {
      if (!user) return [] as AppNotification[];
      const [noticeResult, readResult] = await Promise.all([
        supabase
          .from("app_notifications")
          .select("id, title, body, created_by, created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("app_notification_reads")
          .select("notification_id")
          .eq("user_id", user.id),
      ]);
      if (noticeResult.error) throw noticeResult.error;
      if (readResult.error) throw readResult.error;
      const readIds = new Set((readResult.data ?? []).map((row) => row.notification_id));
      return (noticeResult.data ?? []).map((notice) => ({
        ...notice,
        read: readIds.has(notice.id),
      }));
    },
  });

  const notifications = query.data ?? [];
  return {
    ...query,
    notifications,
    unreadCount: notifications.filter((notice) => !notice.read).length,
  };
};
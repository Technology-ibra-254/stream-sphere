import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Tables } from "@/integrations/supabase/types";
import { filterVisibleNotifications } from "@/lib/notification-visibility";

export type AppNotification = Tables<"app_notifications"> & { read: boolean };

export const useNotificationInbox = () => {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["app-notifications", user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!user) return [] as AppNotification[];
      const [noticeResult, readResult, dismissedResult] = await Promise.all([
        supabase
          .from("app_notifications")
          .select("id, title, body, created_by, created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("app_notification_reads")
          .select("notification_id")
          .eq("user_id", user.id),
        supabase
          .from("app_notification_dismissals")
          .select("notification_id")
          .eq("user_id", user.id),
      ]);
      if (noticeResult.error) throw noticeResult.error;
      if (readResult.error) throw readResult.error;
      if (dismissedResult.error) throw dismissedResult.error;
      const readIds = new Set((readResult.data ?? []).map((row) => row.notification_id));
      const dismissedIds = new Set((dismissedResult.data ?? []).map((row) => row.notification_id));
      return filterVisibleNotifications(
        (noticeResult.data ?? []).map((notice) => ({
          ...notice,
          read: readIds.has(notice.id),
        })),
        dismissedIds,
      );
    },
  });

  const notifications = query.data ?? [];
  return {
    ...query,
    notifications,
    unreadCount: notifications.filter((notice) => !notice.read).length,
  };
};
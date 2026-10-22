import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  ChevronDown,
  Loader2,
  Shield,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";
import { useNotificationInbox } from "@/hooks/use-notifications";
import {
  disablePushNotifications,
  enablePushNotifications,
  getPushOptInStatus,
  isPushConfigured,
} from "@/services/push-notifications";
import { supabase } from "@/integrations/supabase/client";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { toast } from "@/hooks/use-toast";
import BottomNav from "@/components/BottomNav";

const Notifications = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: subscriptionLoading } = useSubscription();
  const { notifications, isLoading, error, unreadCount } = useNotificationInbox();
  const [pushOptedIn, setPushOptedIn] = useState(false);
  const [pushStatusLoading, setPushStatusLoading] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const pushConfigured = isPushConfigured();

  useEffect(() => {
    if (!user || !pushConfigured) return;
    let active = true;
    setPushStatusLoading(true);
    void getPushOptInStatus(user.id)
      .then((enabled) => {
        if (active) setPushOptedIn(enabled);
      })
      .catch(() => {
        if (active) setPushOptedIn(false);
      })
      .finally(() => {
        if (active) setPushStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, pushConfigured]);

  useEffect(() => {
    if (!authLoading && !user) navigate("/profile?view=signin", { replace: true });
  }, [authLoading, user, navigate]);

  const markRead = useMutation({
    mutationFn: async (notificationId: string) => {
      if (!user) throw new Error("Sign in required");
      const { error: insertError } = await supabase
        .from("app_notification_reads")
        .insert({ notification_id: notificationId, user_id: user.id });
      if (insertError) throw insertError;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["app-notifications", user?.id] }),
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      if (!user) return;
      const unreadNotifications = notifications.filter((n) => !n.read);
      if (unreadNotifications.length === 0) return;
      const rows = unreadNotifications.map((n) => ({
        notification_id: n.id,
        user_id: user.id,
      }));
      const { error: insertError } = await supabase.from("app_notification_reads").insert(rows);
      if (insertError) throw insertError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app-notifications", user?.id] });
      toast({
        title: "All marked as read",
        description: "Your notification inbox is up to date.",
      });
    },
  });

  const dismissNotification = useMutation({
    mutationFn: async (notificationId: string) => {
      if (!user) throw new Error("Sign in required");
      const { error: dismissError } = await supabase
        .from("app_notification_dismissals")
        .insert({ notification_id: notificationId, user_id: user.id });
      if (dismissError) throw dismissError;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["app-notifications", user?.id] }),
  });

  const toggleNotification = (id: string, isRead: boolean) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      const isOpening = !next.has(id);
      if (isOpening) {
        next.add(id);
        if (!isRead) {
          markRead.mutate(id);
        }
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const pushPreference = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in required");
      if (pushOptedIn) {
        await disablePushNotifications(user.id);
        return false;
      }
      return enablePushNotifications(user.id);
    },
    onSuccess: (enabled) => {
      setPushOptedIn(enabled);
      toast({
        title: enabled ? "Push notifications enabled" : "Push notifications are off",
        description: enabled
          ? "iBlix updates will now reach this device."
          : "You can still read updates in your notification inbox.",
      });
    },
    onError: (pushError) =>
      toast({
        title: "Could not update push settings",
        description: (pushError as Error).message,
        variant: "destructive",
      }),
  });

  if (authLoading || subscriptionLoading || !user) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center">
        <LoadingSpinner size="lg" variant="primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#141414] text-white flex flex-col">
      {/* Solid Netflix-Style Header (No glassmorphism / No backdrop-blur) */}
      <header className="sticky top-0 z-30 border-b border-[#262626] bg-[#141414]">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-400 hover:bg-[#222222] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
          </button>

          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-[#e50914] px-2 py-0.5 text-xs font-bold text-white shadow-sm">
                {unreadCount}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="flex items-center gap-1.5 rounded bg-[#202020] hover:bg-[#2a2a2a] border border-[#333333] px-3 py-1.5 text-xs font-semibold text-neutral-200 transition-colors disabled:opacity-50"
              >
                {markAllRead.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5 text-neutral-300" />
                )}
                <span className="hidden sm:inline">Mark all read</span>
              </button>
            )}

            {isAdmin && !subscriptionLoading && (
              <button
                type="button"
                onClick={() => navigate("/admin")}
                className="flex items-center gap-1.5 rounded bg-[#202020] hover:bg-[#2a2a2a] border border-[#333333] px-3 py-1.5 text-xs font-semibold text-[#e50914] transition-colors"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 py-6 pb-28">
        {/* Solid Netflix Settings Panel for Push Notifications */}
        <section className="mb-6 rounded-md border border-[#262626] bg-[#1a1a1a] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#222222] border border-[#2f2f2f] text-[#e50914]">
                <BellRing className="h-5 w-5" strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-white">Device Push Notifications</h2>
                  {pushConfigured && pushOptedIn && (
                    <span className="inline-flex items-center rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/30">
                      Active
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-neutral-400">
                  {!pushConfigured
                    ? "Push alerts are not configured. Your in-app notifications still work."
                    : pushOptedIn
                      ? "This device is registered to receive instant alerts for new titles & releases."
                      : "Stay updated with new releases, recommendations, and account alerts."}
                </p>
              </div>
            </div>

            {pushConfigured && (
              <button
                type="button"
                onClick={() => pushPreference.mutate()}
                disabled={pushStatusLoading || pushPreference.isPending}
                className={`flex h-9 shrink-0 items-center justify-center gap-2 rounded px-4 text-xs font-bold transition-colors disabled:opacity-50 ${
                  pushOptedIn
                    ? "bg-[#252525] hover:bg-[#303030] text-neutral-300 border border-[#383838]"
                    : "bg-[#e50914] hover:bg-[#b80710] text-white shadow-sm"
                }`}
              >
                {pushPreference.isPending || pushStatusLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                {pushOptedIn ? "Turn Off" : "Enable Alerts"}
              </button>
            )}
          </div>
        </section>

        {/* Notifications Listing */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <LoadingSpinner size="lg" variant="primary" />
            <p className="text-xs text-neutral-400 font-medium">Loading notifications...</p>
          </div>
        ) : error ? (
          <div className="rounded-md border border-red-900/50 bg-[#1f1515] p-6 text-center">
            <p role="alert" className="text-sm font-semibold text-red-400">
              Notifications could not be loaded. Please try again.
            </p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-[#262626] bg-[#181818] py-20 px-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#222222] border border-[#2f2f2f] text-neutral-500 mb-4">
              <Bell className="h-8 w-8 text-neutral-400" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">You’re all caught up</h2>
            <p className="mt-1 text-xs sm:text-sm text-neutral-400 max-w-sm">
              New updates, recommendations, and account notifications will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((notice) => {
              const isExpanded = expandedIds.has(notice.id);
              return (
                <article
                  key={notice.id}
                  className={`rounded-md border transition-colors overflow-hidden ${
                    notice.read
                      ? "border-[#262626] bg-[#181818] hover:border-[#383838]"
                      : "border-[#383838] bg-[#1c1c1c] hover:border-[#4d4d4d]"
                  }`}
                >
                  {/* Clickable Heading Bar */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggleNotification(notice.id, notice.read)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleNotification(notice.id, notice.read);
                      }
                    }}
                    className="flex cursor-pointer items-center gap-3.5 p-4 sm:p-4.5 select-none hover:bg-[#202020] transition-colors"
                  >
                    {/* Unread indicator / Netflix Red Dot */}
                    <div className="flex items-center justify-center w-3 shrink-0">
                      <span
                        className={`h-2.5 w-2.5 rounded-full transition-colors ${
                          notice.read ? "bg-transparent" : "bg-[#e50914] ring-2 ring-[#e50914]/20"
                        }`}
                        aria-hidden="true"
                      />
                    </div>

                    {/* Heading content: Title & Timestamp */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2
                          className={`text-sm sm:text-[15px] tracking-tight ${
                            notice.read
                              ? "font-semibold text-neutral-300"
                              : "font-bold text-white"
                          }`}
                        >
                          {notice.title}
                        </h2>
                        {!notice.read && (
                          <span className="inline-flex items-center rounded bg-[#e50914] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                            New
                          </span>
                        )}
                      </div>
                      <time
                        className="mt-1 block text-xs text-neutral-400 font-medium"
                        dateTime={notice.created_at}
                      >
                        {new Date(notice.created_at).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                    </div>

                    {/* Action buttons on the right */}
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {!notice.read && (
                        <button
                          type="button"
                          onClick={() => markRead.mutate(notice.id)}
                          disabled={markRead.isPending}
                          aria-label={`Mark "${notice.title}" as read`}
                          title="Mark as read"
                          className="flex h-8 w-8 items-center justify-center rounded text-neutral-400 hover:bg-[#2a2a2a] hover:text-white disabled:opacity-50 transition-colors"
                        >
                          {markRead.isPending && markRead.variables === notice.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => dismissNotification.mutate(notice.id)}
                        disabled={dismissNotification.isPending}
                        aria-label={`Delete "${notice.title}"`}
                        title="Delete notification"
                        className="flex h-8 w-8 items-center justify-center rounded text-neutral-400 hover:bg-red-950/40 hover:text-red-400 disabled:opacity-50 transition-colors"
                      >
                        {dismissNotification.isPending && dismissNotification.variables === notice.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleNotification(notice.id, notice.read)}
                        aria-label={isExpanded ? "Collapse notification" : "Open full notification"}
                        title={isExpanded ? "Collapse" : "Open full notification"}
                        className="flex h-8 w-8 items-center justify-center rounded text-neutral-400 hover:bg-[#2a2a2a] hover:text-white transition-colors"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            isExpanded ? "rotate-180 text-white" : ""
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Full Message Drawer */}
                  {isExpanded && (
                    <div className="border-t border-[#262626] bg-[#121212] px-4 py-4 sm:px-5">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-200 font-normal">
                        {notice.body}
                      </p>
                      <div className="mt-4 flex items-center justify-between border-t border-[#202020] pt-3 text-xs text-neutral-400">
                        <span>
                          Delivered {new Date(notice.created_at).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleNotification(notice.id, notice.read)}
                          className="font-bold text-[#e50914] hover:underline"
                        >
                          Show less
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
};

export default Notifications;

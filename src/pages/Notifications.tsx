import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bell, BellRing, Check, ChevronDown, Loader2, Shield, Trash2 } from "lucide-react";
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
      .then((enabled) => { if (active) setPushOptedIn(enabled); })
      .catch(() => { if (active) setPushOptedIn(false); })
      .finally(() => { if (active) setPushStatusLoading(false); });
    return () => { active = false; };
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

  const dismissNotification = useMutation({
    mutationFn: async (notificationId: string) => {
      if (!user) throw new Error("Sign in required");
      const { error } = await supabase
        .from("app_notification_dismissals")
        .insert({ notification_id: notificationId, user_id: user.id });
      if (error) throw error;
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
        description: enabled ? "iBlix updates can now reach this device." : "You can still read updates in your notification inbox.",
      });
    },
    onError: (pushError) => toast({
      title: "Could not update push settings",
      description: (pushError as Error).message,
      variant: "destructive",
    }),
  });

  if (authLoading || subscriptionLoading || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" variant="primary" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="flex h-9 w-9 items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <Bell className="h-5 w-5 text-primary" />
          <h1 className="flex-1 text-base font-black flex items-center gap-2">
            Notifications
            {unreadCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-primary/20 px-2 py-0.5 text-xs font-bold text-primary">
                {unreadCount}
              </span>
            )}
          </h1>
          {isAdmin && !subscriptionLoading && (
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/80"
            >
              <Shield className="h-4 w-4" /> Admin
            </button>
          )}
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-6">
        <div className="mb-5 flex items-center gap-3 border-b border-border/70 pb-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-primary/10 text-primary">
            <BellRing className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold">Push notifications</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {!pushConfigured
                ? "Push delivery is not configured yet. Your in-app inbox still works."
                : pushOptedIn
                  ? "This device is set to receive iBlix updates."
                  : "Enable alerts for iBlix updates on this device."}
            </p>
          </div>
          {pushConfigured && (
            <button
              type="button"
              onClick={() => pushPreference.mutate()}
              disabled={pushStatusLoading || pushPreference.isPending}
              className="flex h-9 shrink-0 items-center gap-2 border border-border px-3 text-xs font-bold hover:bg-secondary disabled:opacity-50"
            >
              {pushPreference.isPending || pushStatusLoading
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <Bell className="h-4 w-4" />}
              {pushOptedIn ? "Turn off" : "Enable"}
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" variant="primary" /></div>
        ) : error ? (
          <p role="alert" className="py-12 text-center text-sm text-destructive">
            Notifications could not be loaded. Please try again.
          </p>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <Bell className="mb-3 h-8 w-8 text-muted-foreground/60" />
            <p className="font-bold">You’re all caught up</p>
            <p className="mt-1 text-sm text-muted-foreground">New updates for your account will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notice) => {
              const isExpanded = expandedIds.has(notice.id);
              return (
                <article
                  key={notice.id}
                  className={`group rounded-lg border transition-all duration-200 ${
                    notice.read
                      ? "border-border/60 bg-card/40 hover:border-border hover:bg-card/70"
                      : "border-primary/30 bg-primary/5 hover:border-primary/50 hover:bg-primary/10"
                  }`}
                >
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
                    className="flex cursor-pointer items-center gap-3 p-4 select-none"
                  >
                    <span
                      className={`h-2.5 w-2.5 flex-none rounded-full transition-colors ${
                        notice.read ? "bg-transparent" : "bg-primary"
                      }`}
                      aria-hidden="true"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2
                          className={`text-sm tracking-tight ${
                            notice.read ? "font-semibold text-foreground/80" : "font-black text-foreground"
                          }`}
                        >
                          {notice.title}
                        </h2>
                        {!notice.read && (
                          <span className="inline-flex items-center rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary">
                            New
                          </span>
                        )}
                      </div>
                      <time
                        className="mt-0.5 block text-[11px] text-muted-foreground"
                        dateTime={notice.created_at}
                      >
                        {new Date(notice.created_at).toLocaleString()}
                      </time>
                    </div>

                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {!notice.read && (
                        <button
                          type="button"
                          onClick={() => markRead.mutate(notice.id)}
                          disabled={markRead.isPending}
                          aria-label={`Mark ${notice.title} as read`}
                          title="Mark as read"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-50 transition-colors"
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
                        aria-label={`Delete ${notice.title}`}
                        title="Delete notification"
                        className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50 transition-colors"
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
                        title={isExpanded ? "Collapse" : "Open notification"}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-border/50 px-4 pb-4 pt-3">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                        {notice.body}
                      </p>
                      <div className="mt-3 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => toggleNotification(notice.id, notice.read)}
                          className="text-xs font-semibold text-primary hover:underline"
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
      </section>
    </main>
  );
};

export default Notifications;

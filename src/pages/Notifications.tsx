import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bell, Check, Loader2, Shield, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";
import { useNotificationInbox } from "@/hooks/use-notifications";
import { supabase } from "@/integrations/supabase/client";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

const Notifications = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: subscriptionLoading } = useSubscription();
  const { notifications, isLoading, error } = useNotificationInbox();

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
          <h1 className="flex-1 text-base font-black">Notifications</h1>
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
          <div className="divide-y divide-border/70">
            {notifications.map((notice) => (
              <article key={notice.id} className="flex gap-3 py-5">
                <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${notice.read ? "bg-transparent" : "bg-primary"}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h2 className={`text-sm ${notice.read ? "font-semibold" : "font-black"}`}>{notice.title}</h2>
                    <time className="text-[11px] text-muted-foreground" dateTime={notice.created_at}>
                      {new Date(notice.created_at).toLocaleString()}
                    </time>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{notice.body}</p>
                </div>
                <div className="flex flex-col gap-2">
                  {!notice.read && (
                    <button
                      type="button"
                      onClick={() => markRead.mutate(notice.id)}
                      disabled={markRead.isPending}
                      aria-label={`Mark ${notice.title} as read`}
                      title="Mark as read"
                      className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-50"
                    >
                      {markRead.isPending && markRead.variables === notice.id
                        ? <Loader2 className="h-4 w-4 animate-spin" />
                        : <Check className="h-4 w-4" />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => dismissNotification.mutate(notice.id)}
                    disabled={dismissNotification.isPending}
                    aria-label={`Delete ${notice.title}`}
                    title="Delete for me"
                    className="flex h-8 w-8 flex-none items-center justify-center text-muted-foreground hover:text-destructive disabled:opacity-50"
                  >
                    {dismissNotification.isPending && dismissNotification.variables === notice.id
                      ? <Loader2 className="h-4 w-4 animate-spin" />
                      : <Trash2 className="h-4 w-4" />}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default Notifications;
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Shield, Search, Crown, X, Loader2, Bell, Send, MailCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";
import { supabase } from "@/integrations/supabase/client";
import { PREMIUM_PLANS, planLabel, type PlanId } from "@/lib/pricing";
import { toast } from "@/hooks/use-toast";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { Checkbox } from "@/components/ui/checkbox";

interface ProfileRow {
  id: string;
  email: string;
  display_name: string | null;
  subscription_type: PlanId | "free";
  subscription_active: boolean;
  subscription_started_at: string | null;
  subscription_expiry: string | null;
  created_at: string;
}

interface PresenceRow {
  user_id: string;
  last_seen_at: string;
}

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  created_by: string | null;
  created_at: string;
}

interface PaymentRow {
  id: string;
  user_id: string;
  plan_id: string;
  amount_kes: number;
  currency: string;
  status: string;
  method: string | null;
  provider_ref: string | null;
  created_at: string;
}

const fmt = (iso: string | null) => iso ? new Date(iso).toLocaleDateString() : "—";
const ONLINE_WINDOW_MS = 2 * 60 * 1000;
const isUserOnline = (lastSeenAt?: string) => {
  if (!lastSeenAt) return false;
  const timestamp = Date.parse(lastSeenAt);
  const age = Date.now() - timestamp;
  return Number.isFinite(timestamp) && age >= 0 && age <= ONLINE_WINDOW_MS;
};
const fmtLastSeen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const Admin = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: subLoading } = useSubscription();
  const [query, setQuery] = useState("");
  const [notificationTitle, setNotificationTitle] = useState("");
  const [notificationBody, setNotificationBody] = useState("");
  const [emailNotification, setEmailNotification] = useState(false);
  const [editingNotificationId, setEditingNotificationId] = useState<string | null>(null);
  const [draftNotificationTitle, setDraftNotificationTitle] = useState("");
  const [draftNotificationBody, setDraftNotificationBody] = useState("");
  const qc = useQueryClient();

  useEffect(() => {
    if (authLoading || subLoading) return;
    if (!user || !isAdmin) navigate("/", { replace: true });
  }, [user, isAdmin, authLoading, subLoading, navigate]);

  const { data: profiles, isLoading: profilesLoading } = useQuery({
    queryKey: ["admin", "profiles"],
    enabled: !!user && isAdmin,
    queryFn: async () => {
      const [directoryResult, profileRows] = await Promise.all([
        supabase.functions.invoke("admin-communications", {
          body: { action: "list-users" },
        }),
        (async () => {
          const rows: Omit<ProfileRow, "email">[] = [];
          for (let offset = 0; ; offset += 1000) {
            const { data, error } = await supabase
              .from("profiles")
              .select("id, display_name, subscription_type, subscription_active, subscription_started_at, subscription_expiry, created_at")
              .order("created_at", { ascending: false })
              .range(offset, offset + 999);
            if (error) throw error;
            rows.push(...(data ?? []) as Omit<ProfileRow, "email">[]);
            if ((data?.length ?? 0) < 1000) break;
          }
          return rows;
        })(),
      ]);
      if (directoryResult.error) throw directoryResult.error;
      const directory = (directoryResult.data as { users?: { id: string; email: string; created_at: string; name: string | null }[] } | null)?.users ?? [];
      const profilesById = new Map(profileRows.map((profile) => [profile.id, profile]));
      return directory.map((account) => {
        const profile = profilesById.get(account.id);
        return {
          id: account.id,
          email: account.email,
          display_name: profile?.display_name ?? account.name,
          subscription_type: profile?.subscription_type ?? "free",
          subscription_active: profile?.subscription_active ?? false,
          subscription_started_at: profile?.subscription_started_at ?? null,
          subscription_expiry: profile?.subscription_expiry ?? null,
          created_at: profile?.created_at ?? account.created_at,
        } satisfies ProfileRow;
      });
    },
  });
  const profilesError = profilesLoading ? null : profiles === undefined
    ? "Could not load user accounts. Refresh the page or check the admin-communications Edge Function logs."
    : null;

  const { data: presenceRows, isError: presenceError, isLoading: presenceLoading } = useQuery({
    queryKey: ["admin", "presence"],
    enabled: !!user && isAdmin,
    queryFn: async () => {
      const rows: PresenceRow[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase
          .from("user_presence")
          .select("user_id, last_seen_at")
          .range(offset, offset + 999);
        if (error) throw error;
        rows.push(...(data ?? []) as PresenceRow[]);
        if ((data?.length ?? 0) < 1000) break;
      }
      return rows;
    },
    refetchInterval: 30_000,
  });
  const presenceByUser = new Map((presenceRows ?? []).map((presence) => [presence.user_id, presence.last_seen_at]));
  const onlineCount = (profiles ?? []).filter((profile) => isUserOnline(presenceByUser.get(profile.id))).length;

  const { data: notifications } = useQuery({
    queryKey: ["admin", "notifications"],
    enabled: !!user && isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_notifications")
        .select("id, title, body, created_by, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []) as NotificationRow[];
    },
  });

  const { data: payments } = useQuery({
    queryKey: ["admin", "payments"],
    enabled: !!user && isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subscription_payments")
        .select("id, user_id, plan_id, amount_kes, currency, status, method, provider_ref, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as PaymentRow[];
    },
  });

  const updateNotification = useMutation({
    mutationFn: async ({ id, title, body }: { id: string; title: string; body: string }) => {
      const { error } = await supabase
        .from("app_notifications")
        .update({ title, body })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setEditingNotificationId(null);
      setDraftNotificationTitle("");
      setDraftNotificationBody("");
      toast({ title: "Notification updated" });
      qc.invalidateQueries({ queryKey: ["admin", "notifications"] });
      qc.invalidateQueries({ queryKey: ["app-notifications"] });
    },
    onError: (e) => toast({ title: "Update failed", description: (e as Error).message, variant: "destructive" }),
  });

  const deleteNotification = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("app_notifications")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Notification deleted" });
      qc.invalidateQueries({ queryKey: ["admin", "notifications"] });
      qc.invalidateQueries({ queryKey: ["app-notifications"] });
    },
    onError: (e) => toast({ title: "Delete failed", description: (e as Error).message, variant: "destructive" }),
  });

  const grant = useMutation({
    mutationFn: async ({ userId, planId }: { userId: string; planId: PlanId }) => {
      const plan = PREMIUM_PLANS.find((p) => p.id === planId)!;
      const now = new Date();
      const expiry = new Date(now.getTime() + plan.durationDays * 86_400_000);
      const { error } = await supabase
        .from("profiles")
        .update({
          subscription_type: planId,
          subscription_active: true,
          subscription_started_at: now.toISOString(),
          subscription_expiry: expiry.toISOString(),
        })
        .eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Premium granted" });
      qc.invalidateQueries({ queryKey: ["admin", "profiles"] });
    },
    onError: (e) => toast({ title: "Failed", description: (e as Error).message, variant: "destructive" }),
  });

  const revoke = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from("profiles")
        .update({
          subscription_active: false,
          subscription_type: "free",
          subscription_expiry: null,
        })
        .eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Premium revoked" });
      qc.invalidateQueries({ queryKey: ["admin", "profiles"] });
    },
    onError: (e) => toast({ title: "Failed", description: (e as Error).message, variant: "destructive" }),
  });

  const sendNotification = useMutation({
    mutationFn: async ({ title, body }: { title: string; body: string }) => {
      if (!user) throw new Error("Sign in required");
      const { data, error } = await supabase.functions.invoke("admin-communications", {
        body: { action: "send-broadcast-notification", title, message: body },
      });
      if (error) throw error;

      const broadcast = data as {
        push?: {
          configured?: boolean;
          targetedUsers?: number;
          recipients?: number;
          messagesCreated?: number;
          error?: string | null;
        };
      } | null;
      let emailQueued: number | null = null;
      let emailError: string | null = null;
      if (emailNotification) {
        const emailResult = await supabase.functions.invoke("admin-communications", {
          body: { action: "send-broadcast-email", title, message: body },
        });
        if (emailResult.error) {
          emailError = emailResult.error.message;
        } else {
          const emailData = emailResult.data as { queued?: number; failed?: number } | null;
          emailQueued = emailData?.queued ?? 0;
          if (emailData?.failed) emailError = `${emailData.failed} email(s) could not be queued.`;
        }
      }

      return {
        push: broadcast?.push ?? null,
        emailQueued,
        emailError,
      };
    },
    onSuccess: (result) => {
      setNotificationTitle("");
      setNotificationBody("");
      const pushDescription = result.push?.error
        ? `In-app notice saved, but push failed: ${result.push.error}`
        : result.push?.configured
          ? `${result.push.recipients ?? 0} opted-in device(s) received the push.`
          : "In-app notice saved. Configure OneSignal server secrets to enable push delivery.";
      const description = emailNotification
        ? [pushDescription, result.emailError ?? `${result.emailQueued ?? 0} email(s) queued.`].join(" ")
        : pushDescription;
      toast({
        title: "Broadcast processed",
        description,
        variant: result.push?.error || result.emailError ? "destructive" : "default",
      });
      qc.invalidateQueries({ queryKey: ["admin", "notifications"] });
      qc.invalidateQueries({ queryKey: ["app-notifications"] });
    },
    onError: (e) => toast({ title: "Failed to send", description: (e as Error).message, variant: "destructive" }),
  });

  const retryPremiumEmails = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("admin-communications", {
        body: { action: "dispatch-premium-emails" },
      });
      if (error) throw error;
      return data as { dispatched: boolean };
    },
    onSuccess: (result) => {
      toast(result.dispatched
        ? { title: "Priority email queue processed", description: "Check the recipient inbox and spam folder." }
        : { title: "Email queue could not be started", description: "Check the Edge Function secrets and deployment.", variant: "destructive" });
    },
    onError: (error) => toast({ title: "Email retry failed", description: (error as Error).message, variant: "destructive" }),
  });

  if (authLoading || subLoading || !isAdmin) {
    return (
      <div className="page-surface min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" variant="white" />
      </div>
    );
  }

  const filtered = (profiles ?? []).filter((p) => {
    const q = query.toLowerCase();
    if (!q) return true;
    return (p.display_name ?? "").toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) || p.id.includes(q);
  });

  return (
    <div className="page-surface min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="pt-20 pb-16 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="flex items-center gap-2 mb-1">
          <Shield className="h-5 w-5 text-primary" />
          <p className="text-[11px] uppercase tracking-widest text-white/50 font-bold">Hidden</p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black mb-1">Admin Dashboard</h1>
        <p className="text-sm text-white/60 mb-6">Manage users, subscriptions, and payments.</p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6 sm:grid-cols-4">
          <Stat label="Users" value={profilesError ? "—" : profiles?.length ?? 0} />
          <Stat label="Online now" value={presenceError || presenceLoading ? "—" : onlineCount} />
          <Stat label="Active Premium" value={profilesError ? "—" : (profiles ?? []).filter((p) => p.subscription_active).length} />
          <Stat label="Payments (100)" value={payments?.length ?? 0} />
        </div>

        <section className="mb-6 flex flex-col gap-3 border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <h2 className="text-sm font-black">Purchase confirmation emails</h2>
            <p className="mt-1 text-xs text-white/50">Process the priority queue only; old announcement emails will not be sent by this action.</p>
          </div>
          <button
            type="button"
            onClick={() => retryPremiumEmails.mutate()}
            disabled={retryPremiumEmails.isPending}
            className="flex h-9 items-center justify-center gap-2 bg-white/10 px-3 text-xs font-black text-white hover:bg-white/15 disabled:opacity-50"
          >
            {retryPremiumEmails.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
            Retry purchase emails
          </button>
        </section>

        <section className="mb-8 border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <h2 className="text-base font-black">Send a notification</h2>
          </div>
          <p className="mb-3 text-xs text-white/50">
            Push goes to opted-in users. Every broadcast is also saved to the signed-in users&apos; notification inbox.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendNotification.mutate({ title: notificationTitle.trim(), body: notificationBody.trim() });
            }}
            className="space-y-3"
          >
            <input
              value={notificationTitle}
              onChange={(event) => setNotificationTitle(event.target.value)}
              maxLength={120}
              required
              placeholder="Notification title"
              className="h-10 w-full border border-white/10 bg-black/20 px-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <textarea
              value={notificationBody}
              onChange={(event) => setNotificationBody(event.target.value)}
              maxLength={2000}
              required
              rows={4}
              placeholder="Write an update for signed-in users"
              className="w-full resize-y border border-white/10 bg-black/20 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <div className="flex items-center justify-between gap-3">
              <label className="flex min-w-0 items-center gap-2 text-xs text-white/65">
                <Checkbox
                  checked={emailNotification}
                  onCheckedChange={(checked) => setEmailNotification(checked === true)}
                  aria-label="Also email all registered users"
                />
                Also email registered users
              </label>
              <button
                type="submit"
                disabled={sendNotification.isPending || !notificationTitle.trim() || !notificationBody.trim()}
                className="flex h-9 items-center gap-2 bg-primary px-4 text-xs font-black text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sendNotification.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send
              </button>
            </div>
          </form>
        </section>

        <section className="mb-8 border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              <h2 className="text-base font-black">Recent notifications</h2>
            </div>
            <span className="text-[10px] uppercase tracking-widest text-white/45">Admin controls</span>
          </div>

          {editingNotificationId && (
            <form
              className="mb-4 space-y-3 rounded-xl border border-white/10 bg-black/20 p-3"
              onSubmit={(event) => {
                event.preventDefault();
                updateNotification.mutate({
                  id: editingNotificationId,
                  title: draftNotificationTitle.trim(),
                  body: draftNotificationBody.trim(),
                });
              }}
            >
              <input
                value={draftNotificationTitle}
                onChange={(event) => setDraftNotificationTitle(event.target.value)}
                maxLength={120}
                required
                placeholder="Notification title"
                className="h-10 w-full border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <textarea
                value={draftNotificationBody}
                onChange={(event) => setDraftNotificationBody(event.target.value)}
                maxLength={2000}
                required
                rows={4}
                placeholder="Notification body"
                className="w-full resize-y border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingNotificationId(null);
                    setDraftNotificationTitle("");
                    setDraftNotificationBody("");
                  }}
                  className="h-9 px-3 text-xs font-bold text-white/70 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateNotification.isPending || !draftNotificationTitle.trim() || !draftNotificationBody.trim()}
                  className="flex h-9 items-center gap-2 bg-primary px-3 text-xs font-black text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updateNotification.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Save changes
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {(notifications ?? []).map((item) => (
              <div key={item.id} className="rounded-xl border border-white/10 bg-black/20 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-white">{item.title}</p>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-white/65">{item.body}</p>
                    <p className="mt-2 text-[10px] uppercase tracking-widest text-white/45">{new Date(item.created_at).toLocaleString()}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNotificationId(item.id);
                        setDraftNotificationTitle(item.title);
                        setDraftNotificationBody(item.body);
                      }}
                      className="h-8 rounded-md border border-white/10 bg-white/5 px-2 text-[10px] font-black uppercase tracking-widest text-white/75 hover:bg-white/10"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNotification.mutate(item.id)}
                      disabled={deleteNotification.isPending}
                      className="h-8 rounded-md border border-red-400/30 bg-red-500/10 px-2 text-[10px] font-black uppercase tracking-widest text-red-200 hover:bg-red-500/15 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {!notifications?.length && (
              <div className="rounded-xl border border-dashed border-white/10 bg-black/10 p-5 text-center text-sm text-white/40">
                No notifications yet.
              </div>
            )}
          </div>
        </section>

        {/* Users */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-lg font-black flex-1">Users</h2>
            <div className="relative w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="h-9 w-full rounded-lg bg-white/5 border border-white/10 pl-9 pr-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <div className="grid min-w-[760px] grid-cols-[minmax(0,1fr)_160px_100px_130px_180px] text-[10px] uppercase tracking-widest text-white/50 font-bold bg-white/[0.03] px-3 py-2 border-b border-white/10">
              <span>User</span><span>Activity</span><span>Plan</span><span>Status</span><span>Actions</span>
            </div>
            {profilesLoading && (
              <div className="p-6 text-center text-white/50 text-sm">Loading...</div>
            )}
            {profilesError && (
              <div role="alert" className="p-4 text-sm text-red-200">
                {profilesError}
              </div>
            )}
            {filtered.map((p) => {
              const lastSeenAt = presenceByUser.get(p.id);
              const online = isUserOnline(lastSeenAt);
              return (
              <div key={p.id} className="grid min-w-[760px] grid-cols-[minmax(0,1fr)_160px_100px_130px_180px] items-center px-3 py-3 border-b border-white/5 text-xs">
                <div className="min-w-0">
                  <p className="text-white font-bold truncate">{p.display_name || "—"}</p>
                  <p className="text-white/55 text-[10px] truncate">{p.email}</p>
                </div>
                <div className="flex min-w-0 items-center gap-2" title={lastSeenAt ? fmtLastSeen(lastSeenAt) : undefined}>
                  <span className={`h-2 w-2 flex-shrink-0 rounded-full ${online ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)]" : "bg-white/25"}`} />
                  <span className={`truncate text-[10px] ${online ? "font-bold text-emerald-300" : "text-white/50"}`}>
                    {presenceError
                      ? "Unavailable"
                      : presenceLoading
                        ? "Checking..."
                        : online
                          ? "Online now"
                          : lastSeenAt
                            ? `Last seen ${fmtLastSeen(lastSeenAt)}`
                            : "Never seen"}
                  </span>
                </div>
                <span className="text-white/80">{planLabel(p.subscription_type)}</span>
                <span className={p.subscription_active ? "text-green-400 font-bold" : "text-white/40"}>
                  {p.subscription_active ? `Active · ${fmt(p.subscription_expiry)}` : "Free"}
                </span>
                <div className="flex flex-wrap gap-1">
                  {PREMIUM_PLANS.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={() => grant.mutate({ userId: p.id, planId: pl.id })}
                      className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 text-[10px] font-bold"
                      title={`Grant ${pl.label}`}
                    >
                      +{pl.short}
                    </button>
                  ))}
                  {p.subscription_active && (
                    <button
                      onClick={() => revoke.mutate(p.id)}
                      className="px-1.5 py-0.5 rounded bg-red-500/20 hover:bg-red-500/30 text-[10px] font-bold text-red-200"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        </section>

        {/* Payments */}
        <section>
          <h2 className="text-lg font-black mb-3">Recent payments</h2>
          <div className="rounded-2xl border border-white/10 overflow-hidden">
            <div className="grid grid-cols-[1fr_100px_90px_100px_120px] text-[10px] uppercase tracking-widest text-white/50 font-bold bg-white/[0.03] px-3 py-2 border-b border-white/10">
              <span>Ref</span><span>Plan</span><span>Amount</span><span>Method</span><span>Status</span>
            </div>
            {(payments ?? []).map((p) => (
              <div key={p.id} className="grid grid-cols-[1fr_100px_90px_100px_120px] items-center px-3 py-2 border-b border-white/5 text-xs">
                <span className="text-white/70 truncate">{p.provider_ref ?? p.id.slice(0, 8)}</span>
                <span>{planLabel(p.plan_id)}</span>
                <span>KES {p.amount_kes.toFixed(0)}</span>
                <span className="text-white/60">{p.method ?? "—"}</span>
                <span className={
                  p.status === "success" ? "text-green-400 font-bold"
                  : p.status === "failed" ? "text-red-400 font-bold"
                  : "text-yellow-300"
                }>{p.status}</span>
              </div>
            ))}
            {!payments?.length && <div className="p-6 text-center text-white/40 text-sm">No payments yet.</div>}
          </div>
        </section>
      </div>
    </div>
  );
};

const Stat = ({ label, value }: { label: string; value: number | string }) => (
  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
    <p className="text-[10px] uppercase tracking-widest text-white/50 font-bold">{label}</p>
    <p className="text-2xl font-black text-white mt-0.5">{value}</p>
  </div>
);

export default Admin;

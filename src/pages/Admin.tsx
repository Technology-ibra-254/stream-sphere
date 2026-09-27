import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Shield, Search, Crown, X, Loader2, Bell, Send } from "lucide-react";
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

const Admin = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: subLoading } = useSubscription();
  const [query, setQuery] = useState("");
  const [notificationTitle, setNotificationTitle] = useState("");
  const [notificationBody, setNotificationBody] = useState("");
  const [emailNotification, setEmailNotification] = useState(true);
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
      const { error: insertError } = await supabase.from("app_notifications").insert({
        title,
        body,
        created_by: user.id,
      });
      if (insertError) throw insertError;
      if (!emailNotification) return { emailQueued: null as number | null, emailError: null as string | null };
      const { data, error } = await supabase.functions.invoke("admin-communications", {
        body: { action: "send-broadcast-email", title, message: body },
      });
      if (error) return { emailQueued: null, emailError: error.message };
      const result = data as { queued?: number; failed?: number } | null;
      return {
        emailQueued: result?.queued ?? 0,
        emailError: result?.failed ? `${result.failed} email(s) could not be queued.` : null,
      };
    },
    onSuccess: (result) => {
      setNotificationTitle("");
      setNotificationBody("");
      toast({
        title: "In-app notification sent",
        description: emailNotification
          ? result.emailError ?? `${result.emailQueued ?? 0} email(s) queued for delivery.`
          : "It is available in signed-in users’ inboxes.",
        variant: result.emailError ? "destructive" : "default",
      });
      qc.invalidateQueries({ queryKey: ["app-notifications"] });
    },
    onError: (e) => toast({ title: "Failed to send", description: (e as Error).message, variant: "destructive" }),
  });

  if (authLoading || subLoading || !isAdmin) {
    return (
      <div className="page-surface min-h-screen bg-neutral-950 flex items-center justify-center">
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
    <div className="page-surface min-h-screen bg-neutral-950 text-white">
      <Navbar />
      <div className="pt-20 pb-16 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="flex items-center gap-2 mb-1">
          <Shield className="h-5 w-5 text-primary" />
          <p className="text-[11px] uppercase tracking-widest text-white/50 font-bold">Hidden</p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black mb-1">Admin Dashboard</h1>
        <p className="text-sm text-white/60 mb-6">Manage users, subscriptions, and payments.</p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Stat label="Users" value={profilesError ? "—" : profiles?.length ?? 0} />
          <Stat label="Active Premium" value={profilesError ? "—" : (profiles ?? []).filter((p) => p.subscription_active).length} />
          <Stat label="Payments (100)" value={payments?.length ?? 0} />
        </div>

        <section className="mb-8 border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <h2 className="text-base font-black">Send a notification</h2>
          </div>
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
          <div className="rounded-2xl border border-white/10 overflow-hidden">
            <div className="grid grid-cols-[1fr_120px_120px_180px] text-[10px] uppercase tracking-widest text-white/50 font-bold bg-white/[0.03] px-3 py-2 border-b border-white/10">
              <span>User</span><span>Plan</span><span>Status</span><span>Actions</span>
            </div>
            {profilesLoading && (
              <div className="p-6 text-center text-white/50 text-sm">Loading...</div>
            )}
            {profilesError && (
              <div role="alert" className="p-4 text-sm text-red-200">
                {profilesError}
              </div>
            )}
            {filtered.map((p) => (
              <div key={p.id} className="grid grid-cols-[1fr_120px_120px_180px] items-center px-3 py-3 border-b border-white/5 text-xs">
                <div className="min-w-0">
                  <p className="text-white font-bold truncate">{p.display_name || "—"}</p>
                  <p className="text-white/55 text-[10px] truncate">{p.email}</p>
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
            ))}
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

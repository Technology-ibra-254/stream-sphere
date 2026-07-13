
-- 1) Subscription plan enum
CREATE TYPE public.subscription_plan AS ENUM ('free', 'premium_2weeks', 'premium_monthly', 'premium_yearly');

-- 2) Extend profiles with subscription fields
ALTER TABLE public.profiles
  ADD COLUMN subscription_type public.subscription_plan NOT NULL DEFAULT 'free',
  ADD COLUMN subscription_active boolean NOT NULL DEFAULT false,
  ADD COLUMN subscription_started_at timestamptz,
  ADD COLUMN subscription_expiry timestamptz,
  ADD COLUMN country_code text;

-- 3) User roles (separate table — never on profiles)
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 4) Security-definer role check (prevents recursive RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins read all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 5) Subscription payments audit table
CREATE TABLE public.subscription_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id public.subscription_plan NOT NULL,
  amount_kes numeric(12,2) NOT NULL,
  amount_local numeric(12,2),
  currency text NOT NULL DEFAULT 'KES',
  provider text NOT NULL DEFAULT 'intasend',
  provider_ref text,
  status text NOT NULL DEFAULT 'pending', -- pending|success|failed|cancelled
  method text, -- mpesa|card|other
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.subscription_payments TO authenticated;
GRANT ALL ON public.subscription_payments TO service_role;

ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own payments" ON public.subscription_payments
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users insert own pending payments" ON public.subscription_payments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins read all payments" ON public.subscription_payments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_subscription_payments_updated_at
  BEFORE UPDATE ON public.subscription_payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX subscription_payments_user_created_idx
  ON public.subscription_payments (user_id, created_at DESC);
CREATE INDEX subscription_payments_provider_ref_idx
  ON public.subscription_payments (provider_ref);

-- 6) Subscription validity function (auto-expires on read)
CREATE OR REPLACE FUNCTION public.is_subscription_active(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT subscription_active AND subscription_expiry > now()
     FROM public.profiles WHERE id = _user_id),
    false
  )
$$;

-- 7) Sweep expired subscriptions (call from cron and on-demand)
CREATE OR REPLACE FUNCTION public.expire_subscriptions()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  n integer;
BEGIN
  UPDATE public.profiles
  SET subscription_active = false,
      subscription_type = 'free'
  WHERE subscription_active = true
    AND subscription_expiry IS NOT NULL
    AND subscription_expiry <= now();
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

GRANT EXECUTE ON FUNCTION public.expire_subscriptions() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_subscription_active(uuid) TO authenticated, service_role;

-- 8) Admin RLS on profiles (view/manage all)
CREATE POLICY "Admins read all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update all profiles" ON public.profiles
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

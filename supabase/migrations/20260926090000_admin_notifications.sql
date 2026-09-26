CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _role = 'admin' THEN EXISTS (
      SELECT 1
      FROM auth.users
      WHERE id = _user_id
        AND lower(email) = 'iblix.app@gmail.com'
    )
    ELSE EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id AND role = _role
    )
  END
$$;

CREATE TABLE public.app_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(120) NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 120),
  body varchar(2000) NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 2000),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX app_notifications_created_at_idx
  ON public.app_notifications (created_at DESC);

ALTER TABLE public.app_notifications ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.app_notifications TO authenticated;

CREATE POLICY "Authenticated users read app notifications"
  ON public.app_notifications FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Designated admin sends app notifications"
  ON public.app_notifications FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    AND created_by = auth.uid()
  );

CREATE TABLE public.app_notification_reads (
  notification_id uuid NOT NULL REFERENCES public.app_notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notification_id, user_id)
);

CREATE INDEX app_notification_reads_user_idx
  ON public.app_notification_reads (user_id);

ALTER TABLE public.app_notification_reads ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.app_notification_reads TO authenticated;

CREATE POLICY "Users read their notification receipts"
  ON public.app_notification_reads FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users mark their notifications read"
  ON public.app_notification_reads FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
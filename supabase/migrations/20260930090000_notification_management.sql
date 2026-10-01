CREATE TABLE public.app_notification_dismissals (
  notification_id uuid NOT NULL REFERENCES public.app_notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  dismissed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notification_id, user_id)
);

CREATE INDEX app_notification_dismissals_user_idx
  ON public.app_notification_dismissals (user_id);

ALTER TABLE public.app_notification_dismissals ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.app_notification_dismissals TO authenticated;
GRANT ALL ON public.app_notification_dismissals TO service_role;

CREATE POLICY "Users read their own notification dismissals"
  ON public.app_notification_dismissals FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users dismiss notifications for themselves"
  ON public.app_notification_dismissals FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users undo their own notification dismissals"
  ON public.app_notification_dismissals FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

GRANT UPDATE, DELETE ON public.app_notifications TO authenticated;

CREATE POLICY "Designated admin edits notifications"
  ON public.app_notifications FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Designated admin deletes notifications"
  ON public.app_notifications FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

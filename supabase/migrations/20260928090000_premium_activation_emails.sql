CREATE OR REPLACE FUNCTION public.enqueue_premium_activation_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_display_name text;
  v_expiry timestamptz;
  v_days integer;
  v_amount_kes numeric;
  v_plan_name text;
  v_safe_name text;
  v_message_id text;
  v_subject text;
  v_html text;
  v_text text;
BEGIN
  IF NEW.status <> 'success' OR OLD.status = 'success' THEN
    RETURN NEW;
  END IF;

  SELECT u.email, p.display_name, p.subscription_expiry
    INTO v_email, v_display_name, v_expiry
  FROM auth.users u
  JOIN public.profiles p ON p.id = u.id
  WHERE u.id = NEW.user_id
    AND u.email_confirmed_at IS NOT NULL;

  IF v_email IS NULL OR v_expiry IS NULL THEN
    RETURN NEW;
  END IF;

  v_days := CASE NEW.plan_id::text
    WHEN 'premium_2weeks' THEN 14
    WHEN 'premium_monthly' THEN 30
    WHEN 'premium_yearly' THEN 150
    ELSE 30
  END;
  v_amount_kes := NEW.amount_kes;

  v_plan_name := CASE NEW.plan_id::text
    WHEN 'premium_2weeks' THEN 'Premium 2 Weeks'
    WHEN 'premium_monthly' THEN 'Premium Monthly'
    WHEN 'premium_yearly' THEN 'Premium 5 Months'
    ELSE 'Premium'
  END;

  v_display_name := COALESCE(NULLIF(btrim(v_display_name), ''), 'there');
  v_safe_name := replace(replace(replace(replace(replace(v_display_name, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), '''', '&#39;');
  v_message_id := gen_random_uuid()::text;
  v_subject := 'Your iBlix Premium membership is active';

  v_html := '<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:Arial,sans-serif;color:#171717">'
    || '<main style="max-width:600px;margin:24px auto;background:#fff;border:1px solid #e5e5e5">'
    || '<div style="height:6px;background:#dc2626"></div>'
    || '<section style="padding:32px 28px">'
    || '<p style="margin:0 0 12px;color:#b91c1c;font-size:12px;font-weight:bold;letter-spacing:1.5px">MEMBERSHIP CONFIRMED</p>'
    || '<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">Welcome to iBlix Premium, ' || v_safe_name || '.</h1>'
    || '<p style="font-size:16px;line-height:1.6">Your <strong>' || v_plan_name || '</strong> membership is active. Thank you for choosing iBlix.</p>'
    || '<div style="margin:24px 0;padding:18px;background:#fafafa;border:1px solid #eee">'
    || '<p style="margin:0 0 8px;font-size:14px;color:#666">Your plan</p>'
    || '<p style="margin:0 0 16px;font-size:20px;font-weight:bold">' || v_plan_name || ' · ' || v_days::text || ' days</p>'
    || '<p style="margin:0 0 16px;font-size:14px;color:#555">Amount paid: KES ' || to_char(v_amount_kes, 'FM999,999,990.00') || '</p>'
    || '<p style="margin:0 0 8px;font-size:14px;color:#666">Access through</p>'
    || '<p style="margin:0;font-size:16px;font-weight:bold">' || to_char(v_expiry AT TIME ZONE 'UTC', 'FMDay, DD FMMonth YYYY, HH12:MI AM') || ' UTC</p>'
    || '</div>'
    || '<p style="font-size:14px;line-height:1.6;color:#555">Download titles in the iBlix app and watch them offline while your membership is active. Streaming remains available to everyone.</p>'
    || '<p style="margin:26px 0"><a href="https://www.iblix.app/me" style="display:inline-block;padding:12px 18px;background:#dc2626;color:#fff;text-decoration:none;font-weight:bold">Manage your membership</a></p>'
    || '<p style="font-size:13px;line-height:1.6;color:#666">Questions? Reply to this email or contact <a href="mailto:iblix.app@gmail.com" style="color:#b91c1c">iblix.app@gmail.com</a>.</p>'
    || '<p style="margin-top:28px;font-size:12px;color:#888">iBlix · Stream Freely</p>'
    || '</section></main></body></html>';

  v_text := 'MEMBERSHIP CONFIRMED'
    || E'\n\nWelcome to iBlix Premium, ' || v_display_name || '.'
    || E'\nYour ' || v_plan_name || ' membership is active for ' || v_days::text || ' days.'
    || E'\nAmount paid: KES ' || to_char(v_amount_kes, 'FM999,999,990.00') || '.'
    || E'\nAccess through: ' || to_char(v_expiry AT TIME ZONE 'UTC', 'FMDay, DD FMMonth YYYY, HH12:MI AM') || ' UTC.'
    || E'\n\nManage your membership: https://www.iblix.app/me'
    || E'\nQuestions? Contact iblix.app@gmail.com'
    || E'\n\niBlix · Stream Freely';

  INSERT INTO public.email_send_log (
    message_id, template_name, recipient_email, status, metadata
  ) VALUES (
    v_message_id, 'premium_activated', v_email, 'pending',
    jsonb_build_object('payment_id', NEW.id, 'user_id', NEW.user_id, 'plan_id', NEW.plan_id::text, 'days', v_days)
  );

  PERFORM public.enqueue_email(
    'transactional_emails',
    jsonb_build_object(
      'run_id', 'premium-' || NEW.id::text,
      'message_id', v_message_id,
      'idempotency_key', v_message_id,
      'to', v_email,
      'from', 'iBlix <noreply@iblix.app>',
      'sender_domain', 'notify.iblix.app',
      'subject', v_subject,
      'html', v_html,
      'text', v_text,
      'purpose', 'transactional',
      'label', 'premium_activated',
      'queued_at', now()
    )
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER enqueue_premium_activation_email
  AFTER UPDATE OF status ON public.subscription_payments
  FOR EACH ROW
  WHEN (NEW.status = 'success' AND OLD.status IS DISTINCT FROM 'success')
  EXECUTE FUNCTION public.enqueue_premium_activation_email();

REVOKE ALL ON FUNCTION public.enqueue_premium_activation_email() FROM PUBLIC, anon, authenticated;

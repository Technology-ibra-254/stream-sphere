DO $$
BEGIN
  PERFORM pgmq.create('priority_emails');
EXCEPTION WHEN OTHERS THEN
  NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.prioritize_premium_activation_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_msg_id bigint;
  v_message jsonb;
BEGIN
  IF NEW.template_name <> 'premium_activated' OR NEW.status <> 'pending' OR NEW.message_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT q.msg_id, q.message INTO v_msg_id, v_message
  FROM pgmq.q_transactional_emails q
  WHERE q.message->>'message_id' = NEW.message_id
  LIMIT 1
  FOR UPDATE;

  IF v_msg_id IS NOT NULL THEN
    PERFORM pgmq.send('priority_emails', v_message);
    PERFORM pgmq.delete('transactional_emails', v_msg_id);
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prioritize_premium_activation_email() FROM PUBLIC, anon, authenticated;

CREATE CONSTRAINT TRIGGER prioritize_premium_activation_email
  AFTER INSERT ON public.email_send_log
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  WHEN (NEW.template_name = 'premium_activated' AND NEW.status = 'pending')
  EXECUTE FUNCTION public.prioritize_premium_activation_email();

DO $$
DECLARE
  v_msg record;
BEGIN
  FOR v_msg IN
    SELECT msg_id, message
    FROM pgmq.q_transactional_emails
    WHERE message->>'label' = 'premium_activated'
  LOOP
    PERFORM pgmq.send('priority_emails', v_msg.message);
    PERFORM pgmq.delete('transactional_emails', v_msg.msg_id);
  END LOOP;
END;
$$;
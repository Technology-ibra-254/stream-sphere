CREATE OR REPLACE FUNCTION public.redeem_coin_pass(_user_id uuid, _request_id uuid)
RETURNS TABLE(redeemed boolean, balance bigint, pass_expires_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance bigint;
  v_pass_expires_at timestamptz;
  v_subscription_expires_at timestamptz;
  v_access_base timestamptz;
BEGIN
  SELECT coin_pass_expires_at, subscription_expiry
  INTO v_pass_expires_at, v_subscription_expires_at
  FROM public.profiles
  WHERE id = _user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile_not_found';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.app_coin_ledger
    WHERE user_id = _user_id AND source_key = 'coin-pass:' || _request_id::text
  ) THEN
    SELECT public.get_coin_balance(_user_id) INTO v_balance;
    RETURN QUERY SELECT true, v_balance, v_pass_expires_at;
    RETURN;
  END IF;

  SELECT public.get_coin_balance(_user_id) INTO v_balance;
  IF v_balance < 1000 THEN
    RETURN QUERY SELECT false, v_balance, v_pass_expires_at;
    RETURN;
  END IF;

  INSERT INTO public.app_coin_ledger (user_id, amount, source_key, description)
  VALUES (
    _user_id,
    -1000,
    'coin-pass:' || _request_id::text,
    'Redeemed 1,000 coins for 3 days of download access'
  );

  v_access_base := GREATEST(
    now(),
    COALESCE(v_pass_expires_at, now()),
    COALESCE(v_subscription_expires_at, now())
  );

  UPDATE public.profiles
  SET coin_pass_expires_at = v_access_base + interval '3 days'
  WHERE id = _user_id
  RETURNING coin_pass_expires_at INTO v_pass_expires_at;

  SELECT public.get_coin_balance(_user_id) INTO v_balance;
  RETURN QUERY SELECT true, v_balance, v_pass_expires_at;
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_coin_pass(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_coin_pass(uuid, uuid) TO service_role;

DROP FUNCTION IF EXISTS public.submit_daily_quiz_answer(uuid, date, text, smallint, smallint, integer);
DROP TABLE IF EXISTS public.daily_quiz_attempts;

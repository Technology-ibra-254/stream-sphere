CREATE OR REPLACE FUNCTION public.claim_user_referral(_referred_user_id uuid, _invite_code uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer_user_id uuid;
  v_referrer_created_at timestamptz;
  v_referred_created_at timestamptz;
  v_referred_verified_at timestamptz;
  v_payment_id uuid;
BEGIN
  SELECT id, created_at INTO v_referrer_user_id, v_referrer_created_at
  FROM public.profiles
  WHERE invite_code = _invite_code OR id = _invite_code
  ORDER BY (invite_code = _invite_code) DESC
  LIMIT 1;

  IF v_referrer_user_id IS NULL OR v_referrer_user_id = _referred_user_id THEN
    RETURN false;
  END IF;

  SELECT created_at, email_confirmed_at
  INTO v_referred_created_at, v_referred_verified_at
  FROM auth.users
  WHERE id = _referred_user_id;

  IF v_referred_created_at IS NULL
      OR v_referred_verified_at IS NULL
     OR v_referred_created_at < now() - interval '7 days'
     OR v_referrer_created_at >= v_referred_created_at THEN
    RETURN false;
  END IF;

  INSERT INTO public.user_referrals (referrer_user_id, referred_user_id)
  VALUES (v_referrer_user_id, _referred_user_id)
  ON CONFLICT (referred_user_id) DO NOTHING;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  SELECT id INTO v_payment_id
  FROM public.subscription_payments
  WHERE user_id = _referred_user_id AND status = 'success'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_payment_id IS NOT NULL THEN
    UPDATE public.user_referrals
    SET rewarded_at = now(), subscription_payment_id = v_payment_id
    WHERE referred_user_id = _referred_user_id AND rewarded_at IS NULL
    RETURNING referrer_user_id INTO v_referrer_user_id;

    IF v_referrer_user_id IS NOT NULL THEN
      INSERT INTO public.app_coin_ledger (user_id, amount, source_key, description)
      VALUES
        (
          v_referrer_user_id,
          100,
          'referral:' || _referred_user_id::text,
          'Your invited user subscribed to a Premium plan'
        ),
        (
          _referred_user_id,
          100,
          'referral-welcome:' || _referred_user_id::text,
          'Welcome bonus: you subscribed using an invite link'
        )
      ON CONFLICT (user_id, source_key) DO NOTHING;
    END IF;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_user_referral(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_user_referral(uuid, uuid) TO service_role;

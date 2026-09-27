CREATE TABLE public.app_coin_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount integer NOT NULL CHECK (amount <> 0),
  source_key text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, source_key)
);

CREATE INDEX app_coin_ledger_user_created_idx
  ON public.app_coin_ledger (user_id, created_at DESC);

ALTER TABLE public.app_coin_ledger ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.app_coin_ledger TO authenticated;
GRANT ALL ON public.app_coin_ledger TO service_role;

CREATE POLICY "Users read their own coin ledger"
  ON public.app_coin_ledger FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE public.daily_quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quiz_date date NOT NULL,
  question_id text NOT NULL,
  selected_option smallint NOT NULL CHECK (selected_option BETWEEN 0 AND 3),
  is_correct boolean NOT NULL,
  coins_awarded integer NOT NULL DEFAULT 0 CHECK (coins_awarded >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, quiz_date)
);

CREATE INDEX daily_quiz_attempts_date_idx
  ON public.daily_quiz_attempts (quiz_date DESC);

ALTER TABLE public.daily_quiz_attempts ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.daily_quiz_attempts TO authenticated;
GRANT ALL ON public.daily_quiz_attempts TO service_role;

CREATE POLICY "Users read their own daily quiz attempts"
  ON public.daily_quiz_attempts FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

ALTER TABLE public.profiles
  ADD COLUMN invite_code uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  ADD COLUMN coin_pass_expires_at timestamptz;

CREATE TABLE public.user_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  rewarded_at timestamptz,
  subscription_payment_id uuid REFERENCES public.subscription_payments(id) ON DELETE SET NULL,
  CHECK (referrer_user_id <> referred_user_id)
);

CREATE INDEX user_referrals_referrer_created_idx
  ON public.user_referrals (referrer_user_id, created_at DESC);

ALTER TABLE public.user_referrals ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.user_referrals TO authenticated;
GRANT ALL ON public.user_referrals TO service_role;

CREATE POLICY "Users read referrals they sent"
  ON public.user_referrals FOR SELECT TO authenticated
  USING (auth.uid() = referrer_user_id);

CREATE OR REPLACE FUNCTION public.get_coin_balance(_user_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(sum(amount), 0)::bigint
  FROM public.app_coin_ledger
  WHERE user_id = _user_id
$$;

REVOKE ALL ON FUNCTION public.get_coin_balance(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_coin_balance(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.get_coin_account(_user_id uuid)
RETURNS TABLE(balance bigint, pass_expires_at timestamptz, invite_code uuid, rewarded_referrals bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.get_coin_balance(_user_id),
    p.coin_pass_expires_at,
    p.invite_code,
    (SELECT count(*) FROM public.user_referrals r
     WHERE r.referrer_user_id = _user_id AND r.rewarded_at IS NOT NULL)
  FROM public.profiles p
  WHERE p.id = _user_id
$$;

REVOKE ALL ON FUNCTION public.get_coin_account(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_coin_account(uuid) TO service_role;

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
  WHERE invite_code = _invite_code;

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
  IF v_balance < 400 THEN
    RETURN QUERY SELECT false, v_balance, v_pass_expires_at;
    RETURN;
  END IF;

  INSERT INTO public.app_coin_ledger (user_id, amount, source_key, description)
  VALUES (
    _user_id,
    -400,
    'coin-pass:' || _request_id::text,
    'Redeemed 400 coins for 3 days of download access; streaming is already free'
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

CREATE OR REPLACE FUNCTION public.award_referral_coins_after_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer_user_id uuid;
BEGIN
  IF NEW.status <> 'success' OR OLD.status = 'success' THEN
    RETURN NEW;
  END IF;

  UPDATE public.user_referrals
  SET rewarded_at = now(), subscription_payment_id = NEW.id
  WHERE referred_user_id = NEW.user_id AND rewarded_at IS NULL
  RETURNING referrer_user_id INTO v_referrer_user_id;

  IF v_referrer_user_id IS NOT NULL THEN
    INSERT INTO public.app_coin_ledger (user_id, amount, source_key, description)
    VALUES (
      v_referrer_user_id,
      100,
      'referral:' || NEW.user_id::text,
      'Your invited user subscribed to a Premium plan'
    )
    ON CONFLICT (user_id, source_key) DO NOTHING;

    INSERT INTO public.app_coin_ledger (user_id, amount, source_key, description)
    VALUES (
      NEW.user_id,
      100,
      'referral-welcome:' || NEW.user_id::text,
      'Welcome bonus: you subscribed using an invite link'
    )
    ON CONFLICT (user_id, source_key) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER award_referral_coins_after_payment
  AFTER UPDATE OF status ON public.subscription_payments
  FOR EACH ROW
  WHEN (NEW.status = 'success' AND OLD.status IS DISTINCT FROM 'success')
  EXECUTE FUNCTION public.award_referral_coins_after_payment();

CREATE OR REPLACE FUNCTION public.submit_daily_quiz_answer(
  _user_id uuid,
  _quiz_date date,
  _question_id text,
  _selected_option smallint,
  _correct_option smallint,
  _reward integer
)
RETURNS TABLE(is_correct boolean, coins_awarded integer, already_answered boolean, balance bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inserted boolean := false;
  v_existing public.daily_quiz_attempts%ROWTYPE;
  v_correct boolean;
  v_awarded integer;
  v_balance bigint;
BEGIN
  IF _selected_option < 0 OR _selected_option > 3 OR _correct_option < 0 OR _correct_option > 3
     OR _reward < 0 OR _reward > 100 THEN
    RAISE EXCEPTION 'invalid_quiz_answer';
  END IF;

  INSERT INTO public.daily_quiz_attempts (
    user_id, quiz_date, question_id, selected_option, is_correct, coins_awarded
  ) VALUES (
    _user_id, _quiz_date, _question_id, _selected_option,
    _selected_option = _correct_option,
    CASE WHEN _selected_option = _correct_option THEN _reward ELSE 0 END
  )
  ON CONFLICT (user_id, quiz_date) DO NOTHING
  RETURNING true INTO v_inserted;

  IF NOT COALESCE(v_inserted, false) THEN
    SELECT * INTO v_existing
    FROM public.daily_quiz_attempts
    WHERE user_id = _user_id AND quiz_date = _quiz_date;

    SELECT public.get_coin_balance(_user_id) INTO v_balance;
    RETURN QUERY SELECT v_existing.is_correct, v_existing.coins_awarded, true, v_balance;
    RETURN;
  END IF;

  v_correct := _selected_option = _correct_option;
  v_awarded := CASE WHEN v_correct THEN _reward ELSE 0 END;

  IF v_awarded > 0 THEN
    INSERT INTO public.app_coin_ledger (user_id, amount, source_key, description)
    VALUES (
      _user_id,
      v_awarded,
      'daily-quiz:' || _quiz_date::text,
      'Correct answer in the daily movie quiz'
    )
    ON CONFLICT (user_id, source_key) DO NOTHING;
  END IF;

  SELECT public.get_coin_balance(_user_id) INTO v_balance;
  RETURN QUERY SELECT v_correct, v_awarded, false, v_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_daily_quiz_answer(uuid, date, text, smallint, smallint, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_daily_quiz_answer(uuid, date, text, smallint, smallint, integer)
  TO service_role;
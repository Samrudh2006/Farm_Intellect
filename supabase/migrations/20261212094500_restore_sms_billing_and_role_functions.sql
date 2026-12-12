-- Restores the objects that 20260508103500_sms_paid_plan_and_field_ops.sql and
-- 20260308110046_8da7521f describe but that the live project does not contain.
--
-- Measured on the live project (uizqvvezbafowusjgcvr) on 2026-12-12: none of the five
-- tables exist, none of the four functions exist, the sms_subscribers plan columns and
-- constraints are absent, and none of the indexes are present. That whole migration is
-- unapplied rather than half applied.
--
-- Everything here is written to be safe to run more than once and safe to run against the
-- current schema: columns use IF NOT EXISTS, constraints and triggers and policies are
-- dropped before they are created, tables use IF NOT EXISTS, and the functions are
-- CREATE OR REPLACE. The seed rows and the pg_cron scheduling block from the original
-- migration are deliberately not included: they write data and schedule jobs, which is a
-- separate decision.

-- 1. Plan columns the functions and the admin pages read.
ALTER TABLE public.sms_subscribers
  ADD COLUMN IF NOT EXISTS farmer_type text NOT NULL DEFAULT 'self',
  ADD COLUMN IF NOT EXISTS village text,
  ADD COLUMN IF NOT EXISTS gram_panchayat text,
  ADD COLUMN IF NOT EXISTS sevak_id uuid,
  ADD COLUMN IF NOT EXISTS plan_tier text NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS plan_status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS monthly_sms_quota integer NOT NULL DEFAULT 4,
  ADD COLUMN IF NOT EXISTS sms_sent_this_month integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS billing_cycle_start date NOT NULL DEFAULT date_trunc('month', now())::date,
  ADD COLUMN IF NOT EXISTS plan_started_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.sms_subscribers
  DROP CONSTRAINT IF EXISTS sms_subscribers_farmer_type_check,
  ADD CONSTRAINT sms_subscribers_farmer_type_check CHECK (farmer_type IN ('self', 'sevak_registered'));

ALTER TABLE public.sms_subscribers
  DROP CONSTRAINT IF EXISTS sms_subscribers_plan_tier_check,
  ADD CONSTRAINT sms_subscribers_plan_tier_check CHECK (plan_tier IN ('free', 'basic', 'pro', 'institutional'));

ALTER TABLE public.sms_subscribers
  DROP CONSTRAINT IF EXISTS sms_subscribers_plan_status_check,
  ADD CONSTRAINT sms_subscribers_plan_status_check CHECK (plan_status IN ('trial', 'active', 'paused', 'cancelled'));

CREATE INDEX IF NOT EXISTS idx_sms_subscribers_plan_tier ON public.sms_subscribers(plan_tier);
CREATE INDEX IF NOT EXISTS idx_sms_subscribers_plan_status ON public.sms_subscribers(plan_status);
CREATE INDEX IF NOT EXISTS idx_sms_subscribers_sevak_id ON public.sms_subscribers(sevak_id);

-- 2. Functions.
CREATE OR REPLACE FUNCTION public.apply_sms_plan_defaults()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.plan_tier = 'free' THEN
    NEW.monthly_sms_quota := 4;
  ELSIF NEW.plan_tier = 'basic' THEN
    NEW.monthly_sms_quota := 12;
  ELSIF NEW.plan_tier = 'pro' THEN
    NEW.monthly_sms_quota := 30;
  ELSE
    NEW.monthly_sms_quota := 120;
  END IF;

  IF NEW.plan_status IS NULL OR NEW.plan_status = '' THEN
    NEW.plan_status := 'active';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_sms_counter(subscriber_id_input uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.sms_subscribers
  SET sms_sent_this_month = sms_sent_this_month + 1
  WHERE id = subscriber_id_input;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_default_role(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'farmer');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_assign_role(_target_user_id uuid, _new_role app_role)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can assign roles';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_target_user_id, _new_role)
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;

-- Same grants the repo's later migration establishes: no client can call the role
-- functions, and has_role stays callable because RLS policies evaluate as the caller.
REVOKE EXECUTE ON FUNCTION public.assign_default_role(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_assign_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

-- 3. Tables.
CREATE TABLE IF NOT EXISTS public.sms_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  kind text NOT NULL,
  template_key text NOT NULL,
  day_of_week integer NOT NULL,
  send_time time NOT NULL DEFAULT '06:00',
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sms_schedules_day_check CHECK (day_of_week BETWEEN 0 AND 6),
  CONSTRAINT sms_schedules_kind_check CHECK (kind IN ('weather', 'market', 'crop', 'scheme'))
);

CREATE TABLE IF NOT EXISTS public.billing_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id uuid REFERENCES public.sms_subscribers(id) ON DELETE CASCADE,
  account_name text NOT NULL,
  account_type text NOT NULL DEFAULT 'individual',
  plan_tier text NOT NULL DEFAULT 'free',
  billing_status text NOT NULL DEFAULT 'placeholder',
  monthly_budget_paise integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT billing_accounts_type_check CHECK (account_type IN ('individual', 'panchayat', 'fpo', 'enterprise')),
  CONSTRAINT billing_accounts_plan_check CHECK (plan_tier IN ('free', 'basic', 'pro', 'institutional'))
);

CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  billing_account_id uuid REFERENCES public.billing_accounts(id) ON DELETE CASCADE,
  amount_paise integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  payment_provider text NOT NULL DEFAULT 'placeholder',
  provider_ref text,
  status text NOT NULL DEFAULT 'pending',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  CONSTRAINT payment_status_check CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  CONSTRAINT payment_provider_check CHECK (payment_provider IN ('placeholder', 'razorpay', 'cashfree', 'other'))
);

CREATE TABLE IF NOT EXISTS public.missed_call_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  provider text NOT NULL DEFAULT 'placeholder',
  provider_call_id text,
  status text NOT NULL DEFAULT 'received',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  subscriber_id uuid REFERENCES public.sms_subscribers(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  CONSTRAINT missed_call_status_check CHECK (status IN ('received', 'processed', 'ignored', 'failed'))
);

CREATE TABLE IF NOT EXISTS public.sms_opt_out_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id uuid REFERENCES public.sms_subscribers(id) ON DELETE SET NULL,
  phone text NOT NULL,
  keyword text NOT NULL,
  source text NOT NULL DEFAULT 'sms_reply',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_accounts_subscriber_id ON public.billing_accounts(subscriber_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_account ON public.payment_transactions(billing_account_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON public.payment_transactions(status);
CREATE INDEX IF NOT EXISTS idx_missed_call_events_phone ON public.missed_call_events(phone);
CREATE INDEX IF NOT EXISTS idx_missed_call_events_status ON public.missed_call_events(status);
CREATE INDEX IF NOT EXISTS idx_sms_opt_out_events_phone ON public.sms_opt_out_events(phone);
CREATE INDEX IF NOT EXISTS idx_sms_opt_out_events_subscriber ON public.sms_opt_out_events(subscriber_id);

-- 4. Triggers.
DROP TRIGGER IF EXISTS trg_sms_plan_defaults ON public.sms_subscribers;
CREATE TRIGGER trg_sms_plan_defaults
BEFORE INSERT OR UPDATE OF plan_tier ON public.sms_subscribers
FOR EACH ROW EXECUTE FUNCTION public.apply_sms_plan_defaults();

DROP TRIGGER IF EXISTS trg_sms_schedules_updated ON public.sms_schedules;
CREATE TRIGGER trg_sms_schedules_updated
BEFORE UPDATE ON public.sms_schedules
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_billing_accounts_updated ON public.billing_accounts;
CREATE TRIGGER trg_billing_accounts_updated
BEFORE UPDATE ON public.billing_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. RLS and policies, admin-only, matching the original migration.
ALTER TABLE public.sms_schedules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins full access sms_schedules" ON public.sms_schedules;
CREATE POLICY "Admins full access sms_schedules" ON public.sms_schedules
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.billing_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins full access billing_accounts" ON public.billing_accounts;
CREATE POLICY "Admins full access billing_accounts" ON public.billing_accounts
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins full access payment_transactions" ON public.payment_transactions;
CREATE POLICY "Admins full access payment_transactions" ON public.payment_transactions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.missed_call_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins full access missed_call_events" ON public.missed_call_events;
CREATE POLICY "Admins full access missed_call_events" ON public.missed_call_events
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.sms_opt_out_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins full access sms_opt_out_events" ON public.sms_opt_out_events;
CREATE POLICY "Admins full access sms_opt_out_events" ON public.sms_opt_out_events
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

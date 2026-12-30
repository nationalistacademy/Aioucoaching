-- Migration: create payments table
-- Slice B step 4 of Phase 1 multi-agent platform.
-- Payment records. Written by admins/system (service role); read by owner or admin.

CREATE TABLE IF NOT EXISTS public.payments (
  id                      uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  student_subscription_id uuid        REFERENCES public.student_subscriptions(id) ON DELETE SET NULL,
  amount                  numeric(10,2) NOT NULL CHECK (amount >= 0),
  currency                text        NOT NULL DEFAULT 'PKR',
  payment_method          text        CHECK (payment_method IN ('jazzcash','easypaisa','bank_transfer','card','cash','other')),
  transaction_ref         text,
  status                  text        NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending','completed','failed','refunded')),
  paid_at                 timestamptz,
  notes                   text,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.payments IS 'Payment records. Admin/system writes; owner or admin reads.';

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments FORCE ROW LEVEL SECURITY;

CREATE POLICY payments_read
  ON public.payments
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin());

CREATE POLICY payments_admin_insert
  ON public.payments
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY payments_admin_update
  ON public.payments
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY payments_admin_delete
  ON public.payments
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP TRIGGER IF EXISTS payments_set_updated_at ON public.payments;
CREATE TRIGGER payments_set_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

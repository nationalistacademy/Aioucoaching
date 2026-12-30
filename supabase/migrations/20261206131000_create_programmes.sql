-- Migration: create programmes table
-- Slice B step 2 of Phase 1 multi-agent platform.
-- programmes belong to a university (nullable FK for AIOU-internal offerings).

CREATE TABLE IF NOT EXISTS public.programmes (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id  uuid        REFERENCES public.universities(id) ON DELETE SET NULL,
  name           text        NOT NULL,
  code           text,
  level          text        CHECK (level IN ('certificate','diploma','undergraduate','graduate','postgraduate','doctoral')),
  duration_months integer    CHECK (duration_months IS NULL OR duration_months > 0),
  description    text,
  is_active      boolean     NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.programmes IS 'Academic programmes offered by universities. Read by authenticated users; written by admins only.';

ALTER TABLE public.programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programmes FORCE ROW LEVEL SECURITY;

CREATE POLICY programmes_read
  ON public.programmes
  FOR SELECT
  TO authenticated
  USING (is_active OR public.is_admin());

CREATE POLICY programmes_admin_insert
  ON public.programmes
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY programmes_admin_update
  ON public.programmes
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY programmes_admin_delete
  ON public.programmes
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP TRIGGER IF EXISTS programmes_set_updated_at ON public.programmes;
CREATE TRIGGER programmes_set_updated_at
  BEFORE UPDATE ON public.programmes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

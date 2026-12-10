-- Migration: create universities table
-- Slice B step 1 of Phase 1 multi-agent platform.
-- Canonical LMS project: ktmeipbspavgvgecqzwg.
-- College ERP/CMS tables live in a separate Supabase project (cms) and must
-- never be added here.

CREATE TABLE IF NOT EXISTS public.universities (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  slug        text        NOT NULL UNIQUE,
  country     text        NOT NULL DEFAULT 'Pakistan',
  city        text,
  type        text        CHECK (type IN ('public','private','hec_recognized','international')),
  website     text,
  is_active   boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.universities IS 'Reference list of universities (AIOU + Pakistani HEC-recognized + global). Read by authenticated users; written by admins only.';

-- RLS
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities FORCE ROW LEVEL SECURITY;

-- Authenticated users can read active universities (admins see all).
CREATE POLICY universities_read
  ON public.universities
  FOR SELECT
  TO authenticated
  USING (is_active OR public.is_admin());

-- Only admins can insert.
CREATE POLICY universities_admin_insert
  ON public.universities
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- Only admins can update.
CREATE POLICY universities_admin_update
  ON public.universities
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Only admins can delete.
CREATE POLICY universities_admin_delete
  ON public.universities
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- updated_at trigger (reuse existing function if present, else create).
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS universities_set_updated_at ON public.universities;
CREATE TRIGGER universities_set_updated_at
  BEFORE UPDATE ON public.universities
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

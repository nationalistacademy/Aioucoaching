-- Migration: create assignments table
-- Slice B step 3 of Phase 1 multi-agent platform.
-- Assignments belong to a course; visibility gated by enrollment + published flag.

CREATE TABLE IF NOT EXISTS public.assignments (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id        uuid        NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title            text        NOT NULL,
  description      text,
  due_at           timestamptz,
  max_score        numeric(5,2) NOT NULL DEFAULT 100 CHECK (max_score > 0),
  assignment_type  text        NOT NULL DEFAULT 'homework'
                   CHECK (assignment_type IN ('homework','project','lab','exam','essay')),
  is_published     boolean     NOT NULL DEFAULT false,
  created_by       uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.assignments IS 'Course assignments. Visible to enrolled students when published; managed by admins.';

ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments FORCE ROW LEVEL SECURITY;

CREATE POLICY assignments_read
  ON public.assignments
  FOR SELECT
  TO authenticated
  USING ((is_published AND public.is_enrolled(course_id)) OR public.is_admin());

CREATE POLICY assignments_admin_insert
  ON public.assignments
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY assignments_admin_update
  ON public.assignments
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY assignments_admin_delete
  ON public.assignments
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP TRIGGER IF EXISTS assignments_set_updated_at ON public.assignments;
CREATE TRIGGER assignments_set_updated_at
  BEFORE UPDATE ON public.assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

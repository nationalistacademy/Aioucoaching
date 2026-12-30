-- Student academic records (owner-scoped).
CREATE TABLE IF NOT EXISTS public.academic_records (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  semester_id   uuid        REFERENCES public.semesters(id) ON DELETE SET NULL,
  course_code   text,
  course_title  text        NOT NULL,
  credit_hours  numeric,
  grade         text,
  grade_points  numeric,
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.academic_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_records FORCE ROW LEVEL SECURITY;

CREATE POLICY academic_records_owner_select ON public.academic_records FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY academic_records_owner_insert ON public.academic_records FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY academic_records_owner_update ON public.academic_records FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY academic_records_owner_delete ON public.academic_records FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

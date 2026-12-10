-- Student semesters (owner-scoped).
CREATE TABLE IF NOT EXISTS public.semesters (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  semester_label text        NOT NULL,
  programme      text,
  start_date     date,
  end_date       date,
  created_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters FORCE ROW LEVEL SECURITY;

CREATE POLICY semesters_owner_select ON public.semesters FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY semesters_owner_insert ON public.semesters FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY semesters_owner_update ON public.semesters FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY semesters_owner_delete ON public.semesters FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

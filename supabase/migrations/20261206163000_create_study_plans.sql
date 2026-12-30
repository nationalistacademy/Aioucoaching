-- Student study plans (owner-scoped).
CREATE TABLE IF NOT EXISTS public.study_plans (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title      text        NOT NULL,
  due_at     timestamptz,
  completed  boolean     NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plans FORCE ROW LEVEL SECURITY;

CREATE POLICY study_plans_owner_select ON public.study_plans FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY study_plans_owner_insert ON public.study_plans FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY study_plans_owner_update ON public.study_plans FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY study_plans_owner_delete ON public.study_plans FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

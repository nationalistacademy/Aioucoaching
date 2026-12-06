-- Migration: create content table
-- Slice B step 6 of Phase 1 multi-agent platform.
-- Course content (lessons, resources, guides). Visibility gated by enrollment + published.

CREATE TABLE IF NOT EXISTS public.content (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id    uuid        REFERENCES public.courses(id) ON DELETE CASCADE,
  title        text        NOT NULL,
  body         text,
  content_type text        NOT NULL DEFAULT 'lesson'
               CHECK (content_type IN ('lesson','announcement','resource','guide')),
  is_published boolean     NOT NULL DEFAULT false,
  author_id    uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.content IS 'Course content. Visible to enrolled students when published (or all authenticated if no course); managed by admins.';

ALTER TABLE public.content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content FORCE ROW LEVEL SECURITY;

CREATE POLICY content_read
  ON public.content
  FOR SELECT
  TO authenticated
  USING (
    (is_published AND (course_id IS NULL OR public.is_enrolled(course_id)))
    OR public.is_admin()
  );

CREATE POLICY content_admin_insert
  ON public.content
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY content_admin_update
  ON public.content
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY content_admin_delete
  ON public.content
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP TRIGGER IF EXISTS content_set_updated_at ON public.content;
CREATE TRIGGER content_set_updated_at
  BEFORE UPDATE ON public.content
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Migration: create notifications table
-- Slice B step 7 of Phase 1 multi-agent platform.
-- Per-user notifications. Users read/mark-read their own; admins manage.

CREATE TABLE IF NOT EXISTS public.notifications (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title             text        NOT NULL,
  body              text,
  notification_type text        NOT NULL DEFAULT 'info'
                    CHECK (notification_type IN ('info','warning','success','error')),
  is_read           boolean     NOT NULL DEFAULT false,
  link              text,
  created_at        timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.notifications IS 'Per-user notifications. Owner reads/marks-read; admins manage.';

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;

CREATE POLICY notifications_read
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin());

CREATE POLICY notifications_admin_insert
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY notifications_owner_update
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin())
  WITH CHECK (user_id = (SELECT auth.uid()) OR public.is_admin());

CREATE POLICY notifications_owner_delete
  ON public.notifications
  FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin());

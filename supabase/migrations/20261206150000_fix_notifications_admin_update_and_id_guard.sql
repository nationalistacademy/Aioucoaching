-- Follow-up fix: notifications owner-update policy + trigger.
-- 1) Restore admin OR in the RLS policy. The previous tightened migration
--    dropped it, which made the trigger's admin branch unreachable for
--    cross-user admin updates (RLS rejected before the trigger ran).
-- 2) Guard the primary key (id) from being changed by non-admin owners.

DROP POLICY IF EXISTS notifications_owner_update ON public.notifications;
CREATE POLICY notifications_owner_update
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE OR REPLACE FUNCTION public.notifications_owner_update_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.body IS DISTINCT FROM OLD.body
     OR NEW.notification_type IS DISTINCT FROM OLD.notification_type
     OR NEW.link IS DISTINCT FROM OLD.link
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'notification owners may only update is_read'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

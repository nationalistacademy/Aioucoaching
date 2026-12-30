-- Follow-up: tighten notifications owner-update scope.
-- RLS policies are row-level, so column-level restrictions are enforced by a
-- BEFORE UPDATE trigger: non-admin owners may only change is_read; admins (via
-- public.is_admin(), which reads the JWT app_metadata.role server-side) may
-- update any column.

CREATE OR REPLACE FUNCTION public.notifications_owner_update_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Admins / teachers may update anything.
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- Owners may only flip is_read; all other columns must remain unchanged.
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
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

DROP TRIGGER IF EXISTS notifications_owner_update_guard ON public.notifications;
CREATE TRIGGER notifications_owner_update_guard
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.notifications_owner_update_guard();

-- Keep the existing owner-update RLS policy (row-level gate) in place; the
-- trigger above tightens it to column-level. Re-create it to be explicit.
DROP POLICY IF EXISTS notifications_owner_update ON public.notifications;
CREATE POLICY notifications_owner_update
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Follow-up: the profiles table's RLS policies (profiles_insert_own,
-- profiles_update_own, profiles_update_self_or_admin) reference auth.uid() = id,
-- but the authenticated role lacked the underlying table-level INSERT/UPDATE
-- privileges, so client-side writes failed with "permission denied for table
-- profiles" (SQLSTATE 42501) regardless of RLS. Grant the privileges so the
-- policies can take effect. RLS remains the row-level authority.

GRANT INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;

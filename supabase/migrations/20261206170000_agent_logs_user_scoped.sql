-- Allow users to insert/select their own agent_log rows.
-- Admins retain full access via the existing agent_logs_admin_all policy.
-- This makes student-facing agents (e.g. StudentOnboardingAgent) actually
-- record activity instead of silently no-op'ing under admin-only RLS.
CREATE POLICY agent_logs_user_insert
  ON public.agent_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY agent_logs_user_select
  ON public.agent_logs
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

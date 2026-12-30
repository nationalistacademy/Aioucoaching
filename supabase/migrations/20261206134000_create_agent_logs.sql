-- Migration: create agent_logs table
-- Slice B step 5 of Phase 1 multi-agent platform.
-- Internal agent execution logs. Admin-only read/write (backend uses service role).

CREATE TABLE IF NOT EXISTS public.agent_logs (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid        REFERENCES public.profiles(id) ON DELETE SET NULL,
  agent_name     text        NOT NULL,
  action         text        NOT NULL,
  input_summary  text,
  output_summary text,
  status         text        NOT NULL DEFAULT 'success'
                 CHECK (status IN ('success','error','pending')),
  error_message  text,
  duration_ms    integer     CHECK (duration_ms IS NULL OR duration_ms >= 0),
  created_at     timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.agent_logs IS 'Agent execution logs (sanitized). Admin-only.';

ALTER TABLE public.agent_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_logs FORCE ROW LEVEL SECURITY;

CREATE POLICY agent_logs_admin_all
  ON public.agent_logs
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

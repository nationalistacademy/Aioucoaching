-- STAGING-ONLY DRY RUN. Never execute against production.
-- Run only after the proposal schema has been reviewed and applied to a disposable
-- Supabase development branch. This transaction rolls back every test row and gate change.
-- No Metricool adapter/provider call is involved.

begin;

update private.social_autopilot_control
set paused = false,
    pause_reason = null,
    publishing_enabled = true,
    brand_identity_verified = true,
    account_identity_verified = true,
    updated_at = now()
where singleton = true;

do $$
declare
  v_enqueued jsonb;
  v_job_id uuid;
  v_claimed jsonb;
  v_paused_count integer;
begin
  v_enqueued := public.social_autopilot_enqueue(
    'facebook',
    'staging-dry-run-' || gen_random_uuid()::text,
    now() - interval '1 minute',
    '{"dry_run": true, "content_id": "fixture-only"}'::jsonb
  );
  v_job_id := (v_enqueued -> 'job' ->> 'id')::uuid;

  select t.claimed into v_claimed
  from public.social_autopilot_claim_due(10) as t(claimed)
  where t.claimed ->> 'id' = v_job_id::text;

  if v_claimed is null then
    raise exception 'Dry-run failed: due job was not claimed';
  end if;

  perform public.social_autopilot_emergency_pause('staging dry-run assertion');

  select count(*) into v_paused_count
  from public.social_autopilot_claim_due(10);

  if v_paused_count <> 0 then
    raise exception 'Dry-run failed: queue claimed jobs while paused';
  end if;
end;
$$;

rollback;

-- Concurrency check (separate staging-only test):
-- Run claim_due from two simultaneous database sessions against a batch of due
-- fixtures. Assert no job id is returned to both sessions while the lease is valid.

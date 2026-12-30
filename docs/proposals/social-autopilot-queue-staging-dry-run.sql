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

select public.social_autopilot_enqueue(
  'facebook',
  'staging-dry-run-' || gen_random_uuid()::text,
  now() - interval '1 minute',
  '{"dry_run": true, "content_id": "fixture-only"}'::jsonb
) as enqueued_job;

-- Two concurrent sessions running this claim should never receive the same job
-- while its five-minute lease is active (FOR UPDATE SKIP LOCKED).
select * from public.social_autopilot_claim_due(10) as claimed_job;

-- Confirm the emergency stop prevents any further claims inside this transaction.
select public.social_autopilot_emergency_pause('staging dry-run assertion');
select count(*) as claims_while_paused
from public.social_autopilot_claim_due(10);

rollback;
